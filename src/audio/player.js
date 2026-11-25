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
  DEFAULT_VOLUME,
  IDLE_TIMEOUT_MS,
  LOOP_MODES,
  PLAYBACK_START_TIMEOUT_MS,
  PLAYER_STATES,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { getConnection } from '../voice/state.js';
import { subscribe, unsubscribe } from './connection.js';
import { createAudioStreamResource } from './dispatcher.js';
import { createQueue } from './queue.js';
import { clampVolume } from './volume.js';

export class Player {
  #guildId;
  #resolveStream;
  #onExpire;
  #audioPlayer;
  #queue;
  #state;
  #volume;
  #resource;
  #idleTimer;
  #ignoreIdle;
  #shuffle;

  constructor({ guildId, resolveStream, onExpire }) {
    this.#guildId = guildId;
    this.#resolveStream = resolveStream;
    this.#onExpire = onExpire;
    this.#audioPlayer = createAudioPlayer();
    this.#queue = createQueue();
    this.#state = PLAYER_STATES.IDLE;
    this.#volume = DEFAULT_VOLUME;
    this.#resource = null;
    this.#idleTimer = null;
    this.#ignoreIdle = false;
    this.#shuffle = false;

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

    this.#clearIdleTimer();
    this.#setState(PLAYER_STATES.BUFFERING);

    const connection = getConnection(this.#guildId);

    if (!connection) {
      this.#setState(PLAYER_STATES.IDLE);
      throw new Error(VOICE_CONNECTION_ERROR);
    }

    const playing = this.#waitForPlaying();

    try {
      this.#resource = createAudioStreamResource(audioInput, this.#volume);
      subscribe(connection, this.#audioPlayer);
      this.#audioPlayer.play(this.#resource);
      await playing;
      this.#setState(PLAYER_STATES.PLAYING);
    } catch (error) {
      this.#resource = null;
      this.#setState(PLAYER_STATES.IDLE);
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
    this.#audioPlayer.unpause();
    this.#setState(PLAYER_STATES.PLAYING);
  }

  skip() {
    this.#assertStates([PLAYER_STATES.PLAYING, PLAYER_STATES.BUFFERING, PLAYER_STATES.PAUSED]);
    this.#audioPlayer.stop();
    this.#setState(PLAYER_STATES.IDLE);
  }

  stop() {
    this.#ignoreIdle = this.#audioPlayer.state.status !== AudioPlayerStatus.Idle;
    this.#audioPlayer.stop();
    this.#clearIdleTimer();
    this.#queue.clear();
    unsubscribe(getConnection(this.#guildId));
    this.#resource = null;
    this.#setState(PLAYER_STATES.STOPPED);
  }

  destroy() {
    this.#ignoreIdle = this.#audioPlayer.state.status !== AudioPlayerStatus.Idle;
    this.#clearIdleTimer();
    this.#audioPlayer.stop();
    unsubscribe(getConnection(this.#guildId));
    this.#audioPlayer.removeAllListeners();
    this.#queue.clear();
    this.#resource = null;
    this.#setState(PLAYER_STATES.DESTROYED);
  }

  setVolume(volume) {
    this.#volume = clampVolume(volume);
  }

  setLoopMode(mode) {
    this.#queue.setLoopMode(mode);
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
        if (current.status === AudioPlayerStatus.Playing) {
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
    void this.#advance().catch((error) => {
      logger.error({ err: error, guildId: this.#guildId }, PLAYBACK_START_FAILED_ERROR);
      this.#queue.clear();
      this.#startIdleTimer();
    });
  }

  async #advance() {
    const next = this.#selectNextSong();

    if (!next) {
      this.#startIdleTimer();
      return;
    }

    const { song, audioInput } = await this.#resolveStream(next);

    if (this.#state === PLAYER_STATES.DESTROYED || this.#state === PLAYER_STATES.STOPPED) {
      return;
    }

    await this.play(song, audioInput);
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
    this.#idleTimer = setTimeout(() => {
      void this.#handleExpiration();
    }, IDLE_TIMEOUT_MS);
  }

  async #handleExpiration() {
    if (!this.#queue.isEmpty()) {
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
}
