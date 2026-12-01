import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';

import { AudioPlayerStatus, createAudioPlayer } from '@discordjs/voice';

import {
  INVALID_PLAYER_STATE_ERROR,
  NO_CURRENT_SONG_ERROR,
  PLAYBACK_ERROR,
  PLAYBACK_START_FAILED_ERROR,
  STREAM_RESOLUTION_ERROR,
  VOICE_CONNECTION_ERROR,
} from '../constants/errors.js';
import {
  DEFAULT_AUDIO_FILTER,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_PLAYBACK_SPEED,
  DEFAULT_VOLUME,
  LOOP_MODES,
  MILLISECONDS_PER_SECOND,
  PLAYBACK_MAX_CONSECUTIVE_FAILURES,
  PLAYBACK_START_TIMEOUT_MS,
  PLAYER_EVENTS,
  PLAYER_STATES,
  QUEUE_EMPTY_REASON_FINISHED,
  QUEUE_EMPTY_REASON_STOPPED,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { roundSeconds } from '../utils/time.js';
import { getConnection } from '../voice/state.js';
import { subscribe, unsubscribe } from './connection.js';
import { createAudioStreamResource } from './dispatcher.js';
import { applyVolume, normalizeAudioFilter, normalizePlaybackSpeed } from './filters.js';
import { createQueue } from './queue.js';
import { clampVolume } from './volume.js';

function destroyAudioInput(audioInput) {
  if (audioInput instanceof Readable) {
    audioInput.destroy();
  }
}

export class Player extends EventEmitter {
  #guildId;
  #resolveStream;
  #onExpire;
  #shouldExpire;
  #audioPlayer;
  #queue;
  #state;
  #volume;
  #filter;
  #speed;
  #seekSeconds;
  #positionMs;
  #idleTimeoutMs;
  #resource;
  #tracker;
  #subscription;
  #idleTimer;
  #ignoreIdle;
  #shuffle;
  #generation;
  #playToken;
  #advancing;
  #advanceRequested;
  #startedSong;
  #queueEmptyEmitted;
  #destroyedEmitted;
  #userStopped;

  constructor({
    guildId,
    resolveStream,
    onExpire,
    shouldExpire = () => true,
    volume = DEFAULT_VOLUME,
    idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS,
  }) {
    super();
    this.#guildId = guildId;
    this.#resolveStream = resolveStream;
    this.#onExpire = onExpire;
    // A expiração por inatividade é decidida no construtor da sessão: o modo
    // 24/7 consulta a configuração da guild antes de desconectar.
    this.#shouldExpire = shouldExpire;
    this.#audioPlayer = createAudioPlayer();
    this.#queue = createQueue();
    this.#state = PLAYER_STATES.IDLE;
    this.#volume = clampVolume(volume);
    this.#filter = DEFAULT_AUDIO_FILTER;
    this.#speed = DEFAULT_PLAYBACK_SPEED;
    // Ponto de início da leitura da faixa atual; zero até um seek acontecer.
    this.#seekSeconds = 0;
    this.#positionMs = 0;
    this.#idleTimeoutMs = idleTimeoutMs;
    this.#resource = null;
    this.#tracker = null;
    this.#subscription = null;
    this.#idleTimer = null;
    this.#ignoreIdle = false;
    this.#shuffle = false;
    this.#generation = 0;
    this.#playToken = 0;
    this.#advancing = null;
    this.#advanceRequested = false;
    this.#startedSong = null;
    this.#queueEmptyEmitted = false;
    this.#destroyedEmitted = false;
    this.#userStopped = false;

    this.#audioPlayer.on('stateChange', (_previous, current) => {
      if (current.status === AudioPlayerStatus.Idle) {
        this.#handleIdle();
      }
    });
    this.#audioPlayer.on('error', (error) => {
      logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_ERROR);
    });
  }

  async play(song, audioInput) {
    if (!song) {
      throw new Error(NO_CURRENT_SONG_ERROR);
    }

    if (audioInput === null || audioInput === undefined) {
      throw new Error(STREAM_RESOLUTION_ERROR);
    }

    if (this.#queue.getCurrent() !== song) {
      destroyAudioInput(audioInput);
      return false;
    }

    const playToken = ++this.#playToken;
    this.#clearIdleTimer();
    this.#setState(PLAYER_STATES.BUFFERING);

    const connection = getConnection(this.#guildId);

    if (!connection) {
      this.#setState(PLAYER_STATES.IDLE);
      throw new Error(VOICE_CONNECTION_ERROR);
    }

    let resource = null;

    try {
      // O filtro isola a cadeia `-af` por faixa; trocar o preset reinicia o
      // FFmpeg da música atual para aplicar o novo processamento. O seek é o
      // ponto de partida da leitura e a posição é medida a partir dele.
      const { resource: created, tracker } = createAudioStreamResource(
        audioInput,
        this.#volume,
        this.#filter,
        { seekSeconds: this.#seekSeconds, speed: this.#speed },
      );

      resource = created;
      this.#positionMs = this.#seekSeconds * MILLISECONDS_PER_SECOND;

      const subscription = subscribe(connection, this.#audioPlayer);

      if (!subscription) {
        throw new Error(VOICE_CONNECTION_ERROR);
      }

      this.#resource = resource;
      this.#tracker = tracker;
      this.#subscription = subscription;

      const playing = this.#waitForPlaying();
      this.#audioPlayer.play(resource);
      await playing;

      if (playToken !== this.#playToken) {
        this.#destroyResource(resource);
        return false;
      }

      if (this.#audioPlayer.state.status !== AudioPlayerStatus.Playing) {
        this.#destroyResource(resource);
        this.#setState(PLAYER_STATES.IDLE);
        throw new Error(PLAYBACK_START_FAILED_ERROR);
      }

      this.#setState(PLAYER_STATES.PLAYING);
      this.#emitStarted(song);

      return true;
    } catch (error) {
      this.#destroyResource(resource);

      if (playToken !== this.#playToken) {
        return false;
      }

      this.#audioPlayer.stop(true);
      this.#setState(PLAYER_STATES.IDLE);
      void this.#beginAdvance();
      throw error;
    }
  }

  pause() {
    this.#assertStates([PLAYER_STATES.PLAYING, PLAYER_STATES.BUFFERING]);
    this.#audioPlayer.pause();
    this.#setState(PLAYER_STATES.PAUSED);
  }

  resume() {
    this.#assertStates([PLAYER_STATES.PAUSED]);
    this.#clearIdleTimer();
    this.#audioPlayer.unpause();
    this.#setState(PLAYER_STATES.PLAYING);
  }

  skip() {
    this.#assertStates([
      PLAYER_STATES.PLAYING,
      PLAYER_STATES.BUFFERING,
      PLAYER_STATES.PAUSED,
      PLAYER_STATES.IDLE,
    ]);

    this.#generation += 1;
    this.#playToken += 1;
    this.#audioPlayer.stop(true);
    this.#setState(PLAYER_STATES.IDLE);
    this.#emitFinished();
    // Pular durante uma resolução em andamento agenda uma nova passada, que já
    // deve escolher a próxima música.
    void this.#beginAdvance();
  }

  // `stopUserInitiated` diferencia o `/stop` (encerra a sessão) de um stop
  // interno (troca de filtro/seek): o autoplay só completa a fila quando ela
  // termina sozinha, nunca depois de um comando de parada.
  stopUserInitiated() {
    this.stop({ userInitiated: true });
  }

  // Passa a tratar o próximo fim de fila como natural: remover um player 24/7
  // porque a fila acabou não pode ser confundido com um `/stop` do usuário.
  resetUserStop() {
    this.#userStopped = false;
  }

  stop({ userInitiated = false } = {}) {
    this.#userStopped = userInitiated;
    this.#generation += 1;
    this.#playToken += 1;
    this.#advanceRequested = false;
    this.#ignoreIdle = this.#audioPlayer.state.status !== AudioPlayerStatus.Idle;

    try {
      this.#audioPlayer.stop(true);
    } finally {
      try {
        this.#resetPlayback();
      } finally {
        this.#setState(PLAYER_STATES.STOPPED);
        this.#emitFinished();
      }
    }
  }

  destroy() {
    try {
      this.stop();
    } finally {
      try {
        this.#audioPlayer.removeAllListeners();
        this.#queue.clear();
        this.#resource = null;
        this.#tracker = null;
      } finally {
        this.#setState(PLAYER_STATES.DESTROYED);
        this.#emitDestroyed();
      }
    }
  }

  cancelIdleTimer() {
    this.#clearIdleTimer();
  }

  startIdleTimer() {
    this.#startIdleTimer();
  }

  setVolume(volume) {
    this.#volume = clampVolume(volume);
    applyVolume(this.#resource, this.#volume);

    return this.#volume;
  }

  // O preset de áudio vale para a faixa atual e para as próximas; quando há uma
  // faixa tocando, o recurso é recriado para aplicar o novo processamento. A
  // velocidade opcional é combinada com o preset (0.5x–2.0x).
  setFilter(filter, { speed = DEFAULT_PLAYBACK_SPEED } = {}) {
    this.#filter = normalizeAudioFilter(filter);
    this.#speed = normalizePlaybackSpeed(speed ?? DEFAULT_PLAYBACK_SPEED);

    if (this.#hasCurrent()) {
      void this.#restart({ replay: false });
    }

    return { filter: this.#filter, speed: this.#speed };
  }

  getFilter() {
    return this.#filter;
  }

  getSpeed() {
    return this.#speed;
  }

  // Reinicia a leitura da faixa atual no ponto absoluto pedido, mantendo o
  // preset e a velocidade: só o FFmpeg recomeça, a fila não se move.
  seek(seconds) {
    const seekSeconds = Number(seconds);

    if (!Number.isFinite(seekSeconds) || seekSeconds < 0) {
      return false;
    }

    if (!this.#hasCurrent()) {
      return false;
    }

    this.#seekSeconds = roundSeconds(seekSeconds, 3);
    this.#positionMs = this.#seekSeconds * MILLISECONDS_PER_SECOND;

    void this.#restart({ replay: false });

    return true;
  }

  // Posição da faixa atual em milissegundos: o ponto de partida do seek mais o
  // áudio já consumido pelo recurso.
  getPlaybackPositionMs() {
    if (this.#tracker) {
      // O áudio consumido desde a última leitura é somado antes de devolver.
      this.#tracker.sync(this.#resource);

      return this.#tracker.getPositionMs();
    }

    return this.#positionMs;
  }

  // Recarrega a faixa atual do zero, descartando qualquer seek anterior.
  replay() {
    const song = this.#queue.getCurrent();

    if (!song) {
      return null;
    }

    this.#seekSeconds = 0;
    this.#positionMs = 0;

    if (this.#hasCurrent()) {
      void this.#restart({ replay: true });
    }

    return song;
  }

  // Recoloca a faixa anterior no topo da fila e a reproduz, mantendo a faixa
  // interrompida logo depois dela.
  replayPrevious() {
    const song = this.#queue.previous();

    if (!song) {
      return null;
    }

    if (this.#hasCurrent()) {
      void this.#restart({ replay: true });
    }

    return song;
  }

  setLoopMode(mode) {
    this.#queue.setLoopMode(mode);
  }

  getLoopMode() {
    return this.#queue.getLoopMode();
  }

  setShuffle(enabled) {
    this.#shuffle = enabled;
  }

  getVolume() {
    return this.#volume;
  }

  getState() {
    return this.#state;
  }

  getQueue() {
    return this.#queue;
  }

  getCurrentSong() {
    return this.#queue.getCurrent();
  }

  isPlaying() {
    return this.#state === PLAYER_STATES.PLAYING || this.#state === PLAYER_STATES.BUFFERING;
  }

  isBusy() {
    return this.#advancing !== null || this.isPlaying();
  }

  #assertStates(states) {
    if (!states.includes(this.#state)) {
      throw new Error(INVALID_PLAYER_STATE_ERROR);
    }
  }

  #setState(state) {
    const previous = this.#state;
    this.#state = state;
    logger.debug({ guildId: this.#guildId, previous, current: state }, 'Player state changed.');
  }

  // Os eventos só informam o que aconteceu; nenhum listener é obrigatório.
  #emitStarted(song) {
    // Só uma faixa nova zera o seek: uma faixa que começa inicia do zero, mas
    // reiniciar a atual (filtro) ou repeti-la no loop mantém o ponto atual.
    if (this.#startedSong !== song) {
      this.#seekSeconds = 0;
      this.#positionMs = 0;
    }

    this.#startedSong = song;
    this.#queueEmptyEmitted = false;
    // Histórico da sessão alimentado pela reprodução real: o loop de fila e o
    // loop de música repetem a faixa sem criar entradas falsas no `/previous`.
    // No loop a própria faixa repete: `remember` ignora a entrada repetida.
    this.#queue.remember(song);

    this.emit(PLAYER_EVENTS.SONG_STARTED, { guildId: this.#guildId, song, startedAt: new Date() });
  }

  #emitFinished() {
    const song = this.#startedSong;

    if (!song) {
      return;
    }

    this.#startedSong = null;
    this.emit(PLAYER_EVENTS.SONG_FINISHED, {
      guildId: this.#guildId,
      song,
      finishedAt: new Date(),
    });
  }

  // Sem próximas, a faixa em reprodução é a última da fila. A emissão é única
  // por ciclo: uma nova música só chega depois de o ciclo anterior terminar.
  #emitQueueEmpty() {
    if (this.#queueEmptyEmitted || this.#queue.getUpcoming().length > 0) {
      return;
    }

    this.#queueEmptyEmitted = true;
    // O flag é lido pela sessão ao enfileirar recomendações; um `/skip` no
    // limite da fila marca o stop antes da seleção automática falhar.
    const userStopped = this.#userStopped;
    const reason = userStopped ? QUEUE_EMPTY_REASON_STOPPED : QUEUE_EMPTY_REASON_FINISHED;

    this.#userStopped = false;
    this.emit(PLAYER_EVENTS.QUEUE_EMPTY, {
      guildId: this.#guildId,
      // `/stop` (e o fim pedido pelo `/sleeptimer`) não é fim natural da fila.
      reason,
      emptiedAt: new Date(),
    });
  }

  #emitDestroyed() {
    if (this.#destroyedEmitted) {
      return;
    }

    this.#destroyedEmitted = true;
    this.emit(PLAYER_EVENTS.PLAYER_DESTROYED, {
      guildId: this.#guildId,
      destroyedAt: new Date(),
    });
  }

  #clearQueue() {
    this.#queue.clear();
    this.#emitFinished();
  }

  #isActive() {
    return this.#state !== PLAYER_STATES.STOPPED && this.#state !== PLAYER_STATES.DESTROYED;
  }

  #waitForPlaying() {
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        clearTimeout(timer);
        this.#audioPlayer.off('stateChange', onChange);
        this.#audioPlayer.off('error', onError);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(PLAYBACK_START_FAILED_ERROR));
      }, PLAYBACK_START_TIMEOUT_MS);
      const onChange = (_previous, current) => {
        if (
          current.status === AudioPlayerStatus.Playing ||
          current.status === AudioPlayerStatus.Idle
        ) {
          cleanup();
          resolve();
        }
      };
      const onError = (error) => {
        cleanup();
        reject(error);
      };

      this.#audioPlayer.on('stateChange', onChange);
      this.#audioPlayer.on('error', onError);
    });
  }

  #hasCurrent() {
    return this.#queue.getCurrent() !== null && this.#isActive();
  }

  // Reinicia a faixa atual (filtro aplicado) ou a faixa anterior devolvida pela
  // Queue. Na volta, a faixa interrompida não conta como encerrada: o avanço
  // interno só a seleciona de novo, já que ela é a atual da fila.
  #restart({ replay }) {
    const current = this.#queue.getCurrent();
    const replaySong = replay ? current : null;

    this.#generation += 1;
    this.#playToken += 1;
    this.#ignoreIdle = this.#audioPlayer.state.status !== AudioPlayerStatus.Idle;
    this.#advanceRequested = false;

    if (replay) {
      this.#startedSong = null;
    }

    // O recurso é liberado antes do stop para que o FFmpeg da faixa atual seja
    // encerrado e o volume/filtro seguintes não apontem para um recurso parado.
    this.#resetResource();

    try {
      this.#audioPlayer.stop(true);
    } finally {
      void this.#advance({ replaySong });
    }

    return this.#advancing;
  }

  // Avanço explícito: a faixa pedida (ou a atual da fila) é resolvida e tocada
  // sem passar pela seleção automática, o que preserva o histórico e evita
  // consumir uma segunda faixa por engano.
  async #advance({ replaySong = null }) {
    const song = replaySong ?? this.#queue.getCurrent();

    this.#setState(PLAYER_STATES.IDLE);

    if (!song || !this.#isActive()) {
      return;
    }

    const generation = this.#generation;

    try {
      const { audioInput } = await this.#resolveStream(song);

      if (generation !== this.#generation || !this.#isActive()) {
        destroyAudioInput(audioInput);
        return;
      }

      await this.play(song, audioInput);
    } catch (error) {
      if (generation !== this.#generation) {
        return;
      }

      logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_START_FAILED_ERROR);
      void this.#beginAdvance();
    }
  }

  #handleIdle() {
    if (this.#ignoreIdle) {
      this.#ignoreIdle = false;
      return;
    }

    if (this.#state === PLAYER_STATES.DESTROYED || this.#state === PLAYER_STATES.STOPPED) {
      return;
    }

    this.#resource = null;
    this.#setState(PLAYER_STATES.IDLE);
    this.#emitFinished();
    void this.#beginAdvance();
  }

  // Uma faixa que termina enquanto uma resolução está em andamento pede uma nova
  // verificação depois dela: é essa passada que anuncia a fila vazia.
  #beginAdvance() {
    if (this.#advancing) {
      this.#advanceRequested = true;

      return this.#advancing;
    }

    this.#advanceRequested = false;
    this.#advancing = this.#runAdvance()
      .catch((error) => {
        logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_START_FAILED_ERROR);
      })
      .finally(() => {
        this.#advancing = null;

        if (this.#advanceRequested && this.#isActive()) {
          this.#advanceRequested = false;
          void this.#beginAdvance();
        }
      });

    return this.#advancing;
  }

  async #runAdvance() {
    if (!this.#isActive()) {
      return;
    }

    if (!getConnection(this.#guildId)) {
      logger.warn({ guildId: this.#guildId }, VOICE_CONNECTION_ERROR);
      this.#clearQueue();
      this.#startIdleTimer();
      return;
    }

    let failures = 0;

    while (this.#isActive() && failures < PLAYBACK_MAX_CONSECUTIVE_FAILURES) {
      const generation = this.#generation;
      const next = this.#selectNextSong();

      if (!next) {
        this.#startIdleTimer();
        this.#emitQueueEmpty();
        return;
      }

      let resolved = null;

      try {
        resolved = await this.#resolveStream(next);

        if (generation !== this.#generation || !this.#isActive()) {
          destroyAudioInput(resolved.audioInput);
          return;
        }

        // A faixa selecionada já saiu da lista de próximas: se nada mais sobrou,
        // ela é a última e a fila termina quando ela acaba.
        const playing = await this.play(resolved.song, resolved.audioInput);

        if (playing && this.#queue.isEmpty()) {
          this.#startIdleTimer();
          this.#emitQueueEmpty();
        }

        return;
      } catch (error) {
        if (generation !== this.#generation) {
          destroyAudioInput(resolved?.audioInput);
          return;
        }

        failures += 1;
        logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_START_FAILED_ERROR);
      }
    }

    if (this.#isActive()) {
      logger.warn({ guildId: this.#guildId }, PLAYBACK_START_FAILED_ERROR);
      this.#clearQueue();
      this.#startIdleTimer();
      this.#emitQueueEmpty();
    }
  }

  #selectNextSong() {
    const current = this.#queue.getCurrent();

    if (!current) {
      return null;
    }

    if (this.#queue.getLoopMode() === LOOP_MODES.SONG) {
      return current;
    }

    if (this.#queue.getLoopMode() === LOOP_MODES.QUEUE) {
      this.#queue.add(current);
    }

    if (this.#shuffle) {
      this.#queue.shuffle();
    }

    return this.#queue.next();
  }

  #startIdleTimer() {
    this.#clearIdleTimer();

    if (!this.#isActive()) {
      return;
    }

    this.#idleTimer = setTimeout(() => {
      void this.#handleExpiration();
    }, this.#idleTimeoutMs);
  }

  async #handleExpiration() {
    if (!this.#isActive() || !this.#queue.isEmpty()) {
      return;
    }

    if (!this.#shouldExpire()) {
      // 24/7: a conexão é mantida e o timer é rearmado sem derrubar a sessão.
      this.#startIdleTimer();
      return;
    }

    logger.info({ guildId: this.#guildId }, 'Player idle timeout reached.');
    await this.#onExpire();
  }

  #clearIdleTimer() {
    if (this.#idleTimer) {
      clearTimeout(this.#idleTimer);
      this.#idleTimer = null;
    }
  }

  #resetPlayback() {
    this.#clearIdleTimer();
    this.#queue.clear();
    this.#resetResource();
    this.#removeSubscription();
  }

  #resetResource() {
    const resource = this.#resource;

    this.#resource = null;
    this.#tracker = null;
    resource?.playStream?.destroy();
  }

  #destroyResource(resource) {
    if (!resource) {
      return;
    }

    if (this.#resource === resource) {
      this.#resource = null;
      this.#tracker = null;
    }

    resource.playStream?.destroy();
  }

  #removeSubscription() {
    const subscription = this.#subscription;

    this.#subscription = null;
    unsubscribe(subscription);
  }
}
