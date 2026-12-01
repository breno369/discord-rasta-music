import { Player } from '../audio/player.js';
import {
  COMMAND_FAILURE_RESPONSE,
  DOWNLOAD_FAILED_RESPONSE,
  INVALID_LOOP_MODE_RESPONSE,
  INVALID_QUERY_RESPONSE,
  INVALID_QUEUE_POSITION_RESPONSE,
  INVALID_STATE_RESPONSE,
  INVALID_VOLUME_RESPONSE,
  INSUFFICIENT_UPCOMING_RESPONSE,
  LOOP_MODE_OPTION_NAME,
  NO_ACTIVE_PLAYER_RESPONSE,
  NO_BOT_PERMISSIONS_RESPONSE,
  NO_CURRENT_SONG_RESPONSE,
  NO_VOICE_CHANNEL_RESPONSE,
  PLAYBACK_FAILED_RESPONSE,
  PLAY_QUERY_OPTION_NAME,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_FULL_RESPONSE,
  QUEUE_POSITION_OPTION_NAME,
  SOURCE_FAILED_RESPONSE,
  UNSUPPORTED_SOURCE_RESPONSE,
  VOICE_CHANNEL_MISMATCH_RESPONSE,
  VOICE_FAILED_RESPONSE,
  VOLUME_LEVEL_OPTION_NAME,
} from '../constants/commands.js';
import {
  PLAYBACK_ERROR,
  QUEUE_FULL_ERROR,
  SERVICE_FAILED_ERROR,
  SOURCE_RESOLUTION_ERROR,
  STREAM_RESOLUTION_ERROR,
  UNSUPPORTED_SOURCE_ERROR,
  VOICE_CONNECTION_ERROR,
} from '../constants/errors.js';
import {
  ERROR_CODES,
  MIN_SHUFFLE_TRACKS,
  PLAYER_STATES,
  QUEUE_DISPLAY_LIMIT,
  RESULT_CODES,
} from '../constants/settings.js';
import { resolve as resolveAudioInput } from '../download/downloader.js';
import { destroyGuild, ensureGuild, getGuild } from '../models/guild.js';
import { resolveInput } from '../sources/index.js';
import { logger } from '../utils/logger.js';
import { validateVoiceChannel, validateVoiceState } from '../validators/channel.js';
import {
  validateLoopMode,
  validateQuery,
  validateQueuePosition,
  validateUpcomingCount,
  validateVolumeLevel,
  ValidationError,
} from '../validators/command.js';
import { validateBotPermissions } from '../validators/permissions.js';
import { validatePlayInput } from '../validators/url.js';
import { connect } from '../voice/join.js';
import { disconnect as disconnectVoice } from '../voice/leave.js';
import { getVoiceChannelId } from '../voice/state.js';
import * as queueService from './queue-service.js';

const RESPONSE_MESSAGES = Object.freeze({
  [ERROR_CODES.USER_NOT_IN_VOICE]: NO_VOICE_CHANNEL_RESPONSE,
  [ERROR_CODES.VOICE_CHANNEL_MISMATCH]: VOICE_CHANNEL_MISMATCH_RESPONSE,
  [ERROR_CODES.BOT_PERMISSIONS]: NO_BOT_PERMISSIONS_RESPONSE,
  [ERROR_CODES.INVALID_QUERY]: INVALID_QUERY_RESPONSE,
  [ERROR_CODES.UNSUPPORTED_SOURCE]: UNSUPPORTED_SOURCE_RESPONSE,
  [ERROR_CODES.NO_ACTIVE_PLAYER]: NO_ACTIVE_PLAYER_RESPONSE,
  [ERROR_CODES.NO_CURRENT_SONG]: NO_CURRENT_SONG_RESPONSE,
  [ERROR_CODES.INVALID_PLAYER_STATE]: INVALID_STATE_RESPONSE,
  [ERROR_CODES.INVALID_QUEUE_POSITION]: INVALID_QUEUE_POSITION_RESPONSE,
  [ERROR_CODES.INSUFFICIENT_UPCOMING]: INSUFFICIENT_UPCOMING_RESPONSE,
  [ERROR_CODES.INVALID_LOOP_MODE]: INVALID_LOOP_MODE_RESPONSE,
  [ERROR_CODES.INVALID_VOLUME]: INVALID_VOLUME_RESPONSE,
  [ERROR_CODES.QUEUE_EMPTY]: QUEUE_EMPTY_RESPONSE,
  [ERROR_CODES.QUEUE_FULL]: QUEUE_FULL_RESPONSE,
  [ERROR_CODES.SOURCE_FAILED]: SOURCE_FAILED_RESPONSE,
  [ERROR_CODES.DOWNLOAD_FAILED]: DOWNLOAD_FAILED_RESPONSE,
  [ERROR_CODES.VOICE_FAILED]: VOICE_FAILED_RESPONSE,
  [ERROR_CODES.PLAYBACK_FAILED]: PLAYBACK_FAILED_RESPONSE,
});

const playLocks = new Map();

function withGuildLock(guildId, operation) {
  const previous = playLocks.get(guildId) ?? Promise.resolve();
  const result = previous.then(operation, operation);
  const settled = result.then(
    () => undefined,
    () => undefined,
  );

  playLocks.set(guildId, settled);

  return result.finally(() => {
    if (playLocks.get(guildId) === settled) {
      playLocks.delete(guildId);
    }
  });
}

class SessionError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'SessionError';
    this.code = code;
  }
}

function getFailureDetail(error, code) {
  if (error instanceof ValidationError) {
    return null;
  }

  const cause = error?.cause instanceof Error ? error.cause : null;
  const detail = cause?.message || error?.message;
  const isSpecific =
    typeof detail === 'string' && detail.trim() !== '' && detail !== RESPONSE_MESSAGES[code];

  return isSpecific ? detail : null;
}

function toFailure(error) {
  const code = Object.hasOwn(RESPONSE_MESSAGES, error.code)
    ? error.code
    : ERROR_CODES.PLAYBACK_FAILED;
  const detail = getFailureDetail(error, code);

  logger.error({ err: error, code, cause: error?.cause?.message ?? null }, SERVICE_FAILED_ERROR);

  return {
    ok: false,
    code,
    message: RESPONSE_MESSAGES[code] ?? COMMAND_FAILURE_RESPONSE,
    detail,
  };
}

async function guard(operation) {
  try {
    return await operation();
  } catch (error) {
    return toFailure(error);
  }
}

async function resolveSongs(input, requestedBy) {
  try {
    return await resolveInput(input, { requestedBy });
  } catch (error) {
    const code =
      error?.code === ERROR_CODES.UNSUPPORTED_SOURCE
        ? ERROR_CODES.UNSUPPORTED_SOURCE
        : ERROR_CODES.SOURCE_FAILED;
    const message =
      code === ERROR_CODES.UNSUPPORTED_SOURCE ? UNSUPPORTED_SOURCE_ERROR : SOURCE_RESOLUTION_ERROR;

    throw new SessionError(code, message, error);
  }
}

async function resolveStream(song) {
  try {
    const audioInput = await resolveAudioInput(song);

    return { song, audioInput };
  } catch (error) {
    throw new SessionError(ERROR_CODES.DOWNLOAD_FAILED, STREAM_RESOLUTION_ERROR, error);
  }
}

async function createSession(interaction, channel) {
  const { guildId } = interaction;
  const onExpire = () => disconnect(guildId);

  try {
    await connect(channel, { onDisconnect: onExpire });
  } catch (error) {
    throw new SessionError(ERROR_CODES.VOICE_FAILED, VOICE_CONNECTION_ERROR, error);
  }

  const player = new Player({ guildId, resolveStream, onExpire });
  const guild = ensureGuild({ id: guildId, name: interaction.guild?.name ?? '' });
  guild.setPlayer(player);

  return player;
}

function getPlayer(interaction, { validateVoice = true } = {}) {
  const { guildId } = interaction;
  const player = getGuild(guildId)?.getPlayer();

  if (!player || player.getState() === PLAYER_STATES.DESTROYED) {
    throw new SessionError(ERROR_CODES.NO_ACTIVE_PLAYER, NO_ACTIVE_PLAYER_RESPONSE);
  }

  if (validateVoice) {
    validateVoiceState(interaction, getVoiceChannelId(guildId));
  }

  return player;
}

function buildPlayResult({ playlistName, songs, addedCount }) {
  if (playlistName !== null) {
    return {
      ok: true,
      code: RESULT_CODES.PLAY_PLAYLIST_ADDED,
      playlistName,
      count: addedCount,
    };
  }

  return { ok: true, code: RESULT_CODES.PLAY_ADDED, song: songs[0] };
}

export function play(interaction) {
  return withGuildLock(interaction.guildId, () =>
    guard(async () => {
      const query = validateQuery(interaction.options.getString(PLAY_QUERY_OPTION_NAME));
      const input = validatePlayInput(query);
      const channel = validateVoiceChannel(interaction);
      validateBotPermissions(channel);

      const { guildId } = interaction;
      let player = getGuild(guildId)?.getPlayer();

      if (player) {
        validateVoiceState(interaction, getVoiceChannelId(guildId));
      } else {
        player = await createSession(interaction, channel);
      }

      player.cancelIdleTimer();

      try {
        const { playlistName, songs } = await resolveSongs(input, interaction.user.id);
        const addedCount = queueService.addSongs(guildId, songs);

        if (addedCount === 0) {
          throw new SessionError(ERROR_CODES.QUEUE_FULL, QUEUE_FULL_ERROR);
        }

        queueService.promoteCurrent(guildId);

        const result = buildPlayResult({ playlistName, songs, addedCount });

        if (player.isBusy() || player.getState() !== PLAYER_STATES.IDLE) {
          return result;
        }

        const currentSong = player.getCurrentSong();

        if (!currentSong) {
          return result;
        }

        let audioInput = null;

        try {
          ({ audioInput } = await resolveStream(currentSong));
        } catch (error) {
          player.skip();
          throw error;
        }

        await player.play(currentSong, audioInput);

        return result;
      } catch (error) {
        if (player.getState() === PLAYER_STATES.IDLE && !player.isBusy()) {
          player.skip();
        }

        throw error;
      }
    }),
  );
}

export function pause(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    if (!player.isPlaying()) {
      throw new SessionError(ERROR_CODES.INVALID_PLAYER_STATE, INVALID_STATE_RESPONSE);
    }

    player.pause();

    return { ok: true, code: RESULT_CODES.PAUSED };
  });
}

export function resume(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    if (player.getState() !== PLAYER_STATES.PAUSED) {
      throw new SessionError(ERROR_CODES.INVALID_PLAYER_STATE, INVALID_STATE_RESPONSE);
    }

    player.cancelIdleTimer();
    player.resume();

    return { ok: true, code: RESULT_CODES.RESUMED };
  });
}

export function skip(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    if (!player.getCurrentSong()) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }

    player.skip();

    return { ok: true, code: RESULT_CODES.SKIPPED };
  });
}

export function stop(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    try {
      player.stop();
    } catch (error) {
      throw new SessionError(ERROR_CODES.PLAYBACK_FAILED, PLAYBACK_ERROR, error);
    } finally {
      disconnect(interaction.guildId);
    }

    return { ok: true, code: RESULT_CODES.STOPPED };
  });
}

export function queue(interaction) {
  return guard(() => {
    const snapshot = queueService.getSnapshot(interaction.guildId, QUEUE_DISPLAY_LIMIT);

    if (!snapshot) {
      throw new SessionError(ERROR_CODES.NO_ACTIVE_PLAYER, NO_ACTIVE_PLAYER_RESPONSE);
    }

    return { ok: true, code: RESULT_CODES.QUEUE, queue: snapshot };
  });
}

export function remove(interaction) {
  return guard(() => {
    getPlayer(interaction);

    const { guildId } = interaction;
    const upcomingCount = queueService.getUpcomingCount(guildId);
    const position = validateQueuePosition(
      interaction.options.getInteger(QUEUE_POSITION_OPTION_NAME, true),
      upcomingCount,
    );
    const song = queueService.removeUpcomingAt(guildId, position);

    if (!song) {
      throw new SessionError(ERROR_CODES.INVALID_QUEUE_POSITION, INVALID_QUEUE_POSITION_RESPONSE);
    }

    return { ok: true, code: RESULT_CODES.QUEUE_REMOVED, song };
  });
}

export function clear(interaction) {
  return guard(() => {
    getPlayer(interaction);

    const count = queueService.clearUpcoming(interaction.guildId);

    return { ok: true, code: RESULT_CODES.QUEUE_CLEARED, count };
  });
}

export function shuffle(interaction) {
  return guard(() => {
    getPlayer(interaction);

    const { guildId } = interaction;
    const count = validateUpcomingCount(queueService.getUpcomingCount(guildId), MIN_SHUFFLE_TRACKS);

    queueService.shuffleUpcoming(guildId);

    return { ok: true, code: RESULT_CODES.QUEUE_SHUFFLED, count };
  });
}

export function loop(interaction) {
  return guard(() => {
    const mode = validateLoopMode(interaction.options.getString(LOOP_MODE_OPTION_NAME, true));
    const player = getPlayer(interaction);

    player.setLoopMode(mode);

    return { ok: true, code: RESULT_CODES.LOOP_SET, mode };
  });
}

export function volume(interaction) {
  return guard(() => {
    const level = validateVolumeLevel(
      interaction.options.getInteger(VOLUME_LEVEL_OPTION_NAME, true),
    );
    const player = getPlayer(interaction);
    const currentVolume = player.setVolume(level);

    return { ok: true, code: RESULT_CODES.VOLUME_SET, volume: currentVolume };
  });
}

export function join(interaction) {
  return withGuildLock(interaction.guildId, () =>
    guard(async () => {
      const channel = validateVoiceChannel(interaction);

      validateBotPermissions(channel);

      const { guildId } = interaction;
      const player = getGuild(guildId)?.getPlayer();

      if (player) {
        const botChannelId = getVoiceChannelId(guildId);

        if (botChannelId) {
          validateVoiceState(interaction, botChannelId);

          return { ok: true, code: RESULT_CODES.ALREADY_CONNECTED, channel: channel.name };
        }

        disconnect(guildId);
      }

      const created = await createSession(interaction, channel);

      created.startIdleTimer();

      return { ok: true, code: RESULT_CODES.JOINED, channel: channel.name };
    }),
  );
}

export function leave(interaction) {
  return withGuildLock(interaction.guildId, () =>
    guard(() => {
      getPlayer(interaction);

      const disconnected = disconnect(interaction.guildId);

      return { ok: true, code: RESULT_CODES.LEFT, disconnected };
    }),
  );
}

export function disconnect(guildId) {
  const player = getGuild(guildId)?.getPlayer();

  if (!player) {
    return false;
  }

  try {
    player.destroy();
  } catch (error) {
    logger.error({ err: error, guildId }, PLAYBACK_ERROR);
  }

  try {
    disconnectVoice(guildId);
  } catch (error) {
    logger.error({ err: error, guildId }, VOICE_CONNECTION_ERROR);
  }

  destroyGuild(guildId);

  return true;
}

export function hasSession(guildId) {
  return getGuild(guildId) !== null;
}
