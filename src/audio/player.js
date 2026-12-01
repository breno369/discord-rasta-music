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
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_VOLUME,
  LOOP_MODES,
  PLAYBACK_MAX_CONSECUTIVE_FAILURES,
  PLAYBACK_START_TIMEOUT_MS,
  PLAYER_STATES,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { getConnection } from '../voice/state.js';
import { subscribe, unsubscribe } from './connection.js';
import { createAudioStreamResource } from './dispatcher.js';
import { applyVolume } from './filters.js';
import { createQueue } from './queue.js';
import { clampVolume } from './volume.js';

function destroyAudioInput(audioInput) {
  if (audioInput instanceof Readable) {
    audioInput.destroy();
  }
}

export class Player {
  #guildId;
  #resolveStream;
  #onExpire;
  #onSongStarted;
  #audioPlayer;
  #queue;
  #state;
  #volume;
  #idleTimeoutMs;
  #resource;
  #subscription;
  #idleTimer;
  #ignoreIdle;
  #shuffle;
  #generation;
  #playToken;
  #advancing;
  #advanceRequested;

  constructor({
    guildId,
    resolveStream,
    onExpire,
    onSongStarted = null,
    volume = DEFAULT_VOLUME,
    idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS,
  }) {
    this.#guildId = guildId;
    this.#resolveStream = resolveStream;
    this.#onExpire = onExpire;
    this.#onSongStarted = onSongStarted;
    this.#audioPlayer = createAudioPlayer();
    this.#queue = createQueue();
    this.#state = PLAYER_STATES.IDLE;
    this.#volume = clampVolume(volume);
    this.#idleTimeoutMs = idleTimeoutMs;
    this.#resource = null;
    this.#subscription = null;
    this.#idleTimer = null;
    this.#ignoreIdle = false;
    this.#shuffle = false;
    this.#generation = 0;
    this.#playToken = 0;
    this.#advancing = null;
    this.#advanceRequested = false;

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
      resource = createAudioStreamResource(audioInput, this.#volume);

      const subscription = subscribe(connection, this.#audioPlayer);

      if (!subscription) {
        throw new Error(VOICE_CONNECTION_ERROR);
      }

      this.#resource = resource;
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
      void Promise.resolve(this.#onSongStarted?.(song, this.#guildId)).catch((error) => {
        logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_ERROR);
      });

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

    const wasActive = this.#audioPlayer.state.status !== AudioPlayerStatus.Idle;
    const advanceInProgress = this.#advancing !== null;

    this.#generation += 1;
    this.#playToken += 1;
    this.#audioPlayer.stop(true);
    this.#setState(PLAYER_STATES.IDLE);
    void this.#beginAdvance({ restart: !wasActive || advanceInProgress });
  }

  stop() {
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
      } finally {
        this.#setState(PLAYER_STATES.DESTROYED);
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
    void this.#beginAdvance();
  }

  #beginAdvance({ restart = false } = {}) {
    if (this.#advancing) {
      if (restart) {
        this.#advanceRequested = true;
      }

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
      this.#queue.clear();
      this.#startIdleTimer();
      return;
    }

    let failures = 0;

    while (this.#isActive() && failures < PLAYBACK_MAX_CONSECUTIVE_FAILURES) {
      const generation = this.#generation;
      const next = this.#selectNextSong();

      if (!next) {
        this.#startIdleTimer();
        return;
      }

      let resolved = null;

      try {
        resolved = await this.#resolveStream(next);

        if (generation !== this.#generation || !this.#isActive()) {
          destroyAudioInput(resolved.audioInput);
          return;
        }

        await this.play(resolved.song, resolved.audioInput);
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
      this.#queue.clear();
      this.#startIdleTimer();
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
    this.#destroyResource(this.#resource);
    this.#removeSubscription();
  }

  #destroyResource(resource) {
    if (!resource) {
      return;
    }

    if (this.#resource === resource) {
      this.#resource = null;
    }

    resource.playStream?.destroy();
  }

  #removeSubscription() {
    const subscription = this.#subscription;

    this.#subscription = null;
    unsubscribe(subscription);
  }
}
