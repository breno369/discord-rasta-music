import { Player } from '../audio/player.js';
import {
  ADMIN_PERMISSION_RESPONSE,
  COMMAND_FAILURE_RESPONSE,
  DOWNLOAD_FAILED_RESPONSE,
  INVALID_IDLE_TIMEOUT_RESPONSE,
  INVALID_LOOP_MODE_RESPONSE,
  INVALID_PLAYLIST_NAME_RESPONSE,
  INVALID_QUERY_RESPONSE,
  INVALID_QUEUE_POSITION_RESPONSE,
  INVALID_STATE_RESPONSE,
  INVALID_VOLUME_RESPONSE,
  INSUFFICIENT_UPCOMING_RESPONSE,
  LOOP_MODE_OPTION_NAME,
  NO_ACTIVE_PLAYER_RESPONSE,
  NO_BOT_PERMISSIONS_RESPONSE,
  NO_CURRENT_SONG_RESPONSE,
  NO_RESULTS_RESPONSE,
  NO_VOICE_CHANNEL_RESPONSE,
  PLAYBACK_FAILED_RESPONSE,
  PLAY_QUERY_OPTION_NAME,
  PLAY_SOURCE_OPTION_NAME,
  PLAYLIST_ALREADY_EXISTS_RESPONSE,
  PLAYLIST_FULL_RESPONSE,
  PLAYLIST_NOT_FOUND_RESPONSE,
  PLAYLIST_SONG_NOT_FOUND_RESPONSE,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_FULL_RESPONSE,
  QUEUE_POSITION_OPTION_NAME,
  SEARCH_QUERY_OPTION_NAME,
  SEARCH_RESULT_OPTION_VALUE,
  SEARCH_SOURCE_OPTION_NAME,
  SOURCE_FAILED_RESPONSE,
  STORAGE_FAILED_RESPONSE,
  UNSUPPORTED_SOURCE_RESPONSE,
  VOICE_CHANNEL_MISMATCH_RESPONSE,
  VOICE_FAILED_RESPONSE,
  VOLUME_LEVEL_OPTION_NAME,
} from '../constants/commands.js';
import {
  INVALID_IDLE_TIMEOUT_ERROR,
  INVALID_PLAYLIST_NAME_ERROR,
  NO_RESULTS_ERROR,
  PLAYBACK_ERROR,
  PLAYLIST_NOT_FOUND_ERROR,
  QUEUE_FULL_ERROR,
  SEARCH_SELECTION_FAILED_ERROR,
  SERVICE_FAILED_ERROR,
  SOURCE_RESOLUTION_ERROR,
  STREAM_RESOLUTION_ERROR,
  UNSUPPORTED_SOURCE_ERROR,
  VOICE_CONNECTION_ERROR,
} from '../constants/errors.js';
import {
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_VOLUME,
  ERROR_CODES,
  MAX_HISTORY_ITEMS,
  MAX_IDLE_TIMEOUT_MS,
  MIN_IDLE_TIMEOUT_MS,
  MIN_SHUFFLE_TRACKS,
  PLAYER_STATES,
  QUEUE_DISPLAY_LIMIT,
  RESULT_CODES,
  SEARCH_MENU_TIMEOUT_MS,
  SEARCH_RESULTS_LIMIT,
  SOURCE_AUTO,
  SOURCES,
} from '../constants/settings.js';
import { resolve as resolveAudioInput } from '../download/downloader.js';
import { destroyGuild, ensureGuild, getGuild } from '../models/guild.js';
import { Song } from '../models/song.js';
import {
  detectSource,
  resolveInput,
  resolveSearchSource,
  searchRecords,
} from '../sources/index.js';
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
import * as historyService from './history-service.js';
import * as playlistService from './playlist-service.js';
import * as queueService from './queue-service.js';
import * as settingsStorage from '../storage/settings.js';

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
  [ERROR_CODES.NO_RESULTS]: NO_RESULTS_RESPONSE,
  [ERROR_CODES.SOURCE_FAILED]: SOURCE_FAILED_RESPONSE,
  [ERROR_CODES.DOWNLOAD_FAILED]: DOWNLOAD_FAILED_RESPONSE,
  [ERROR_CODES.VOICE_FAILED]: VOICE_FAILED_RESPONSE,
  [ERROR_CODES.PLAYBACK_FAILED]: PLAYBACK_FAILED_RESPONSE,
  [ERROR_CODES.INVALID_PLAYLIST_NAME]: INVALID_PLAYLIST_NAME_RESPONSE,
  [ERROR_CODES.PLAYLIST_NOT_FOUND]: PLAYLIST_NOT_FOUND_RESPONSE,
  [ERROR_CODES.PLAYLIST_ALREADY_EXISTS]: PLAYLIST_ALREADY_EXISTS_RESPONSE,
  [ERROR_CODES.PLAYLIST_FULL]: PLAYLIST_FULL_RESPONSE,
  [ERROR_CODES.PLAYLIST_SONG_NOT_FOUND]: PLAYLIST_SONG_NOT_FOUND_RESPONSE,
  [ERROR_CODES.INVALID_IDLE_TIMEOUT]: INVALID_IDLE_TIMEOUT_RESPONSE,
  [ERROR_CODES.ADMIN_PERMISSION]: ADMIN_PERMISSION_RESPONSE,
  [ERROR_CODES.STORAGE_FAILED]: STORAGE_FAILED_RESPONSE,
});

const playLocks = new Map();
const pendingSelections = new Map();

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

async function resolveSongs(input, requestedBy, source = SOURCE_AUTO) {
  try {
    return await resolveInput(input, { requestedBy, source });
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

async function searchCandidates(query, requestedBy, source, limit = SEARCH_RESULTS_LIMIT) {
  try {
    return await searchRecords(query, source, requestedBy, limit);
  } catch (error) {
    if (error instanceof SessionError) {
      throw error;
    }

    throw new SessionError(ERROR_CODES.SOURCE_FAILED, SOURCE_RESOLUTION_ERROR, error);
  }
}

function requireResults(records) {
  if (records.length === 0) {
    throw new SessionError(ERROR_CODES.NO_RESULTS, NO_RESULTS_ERROR);
  }

  return records;
}

async function resolveSearchResults(query, requestedBy, source) {
  return requireResults(await searchCandidates(query, requestedBy, source));
}

async function syncSearchResults(query, requestedBy, limit) {
  return searchCandidates(query, requestedBy, SOURCES.YOUTUBE, limit).catch((error) => {
    logger.warn({ err: error }, SEARCH_SELECTION_FAILED_ERROR);

    return [];
  });
}

async function resolveStream(song) {
  try {
    const audioInput = await resolveAudioInput(song);

    return { song, audioInput };
  } catch (error) {
    throw new SessionError(ERROR_CODES.DOWNLOAD_FAILED, STREAM_RESOLUTION_ERROR, error);
  }
}

async function getGuildSettings(guildId) {
  try {
    return await settingsStorage.load(guildId);
  } catch (error) {
    logger.error({ err: error, guildId }, 'Failed to load guild settings.');
    return { defaultVolume: DEFAULT_VOLUME, idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS };
  }
}

async function createSession(interaction, channel) {
  const { guildId } = interaction;
  const onExpire = () => disconnect(guildId);
  const settings = await getGuildSettings(guildId);

  try {
    await connect(channel, { onDisconnect: onExpire });
  } catch (error) {
    throw new SessionError(ERROR_CODES.VOICE_FAILED, VOICE_CONNECTION_ERROR, error);
  }

  const player = new Player({
    guildId,
    resolveStream,
    onExpire,
    onSongStarted: handleSongStarted,
    volume: settings.defaultVolume,
    idleTimeoutMs: settings.idleTimeoutMs,
  });
  const guild = ensureGuild({ id: guildId, name: interaction.guild?.name ?? '' });
  guild.setPlayer(player);

  return player;
}

async function handleSongStarted(song, guildId) {
  try {
    await historyService.add(guildId, song, MAX_HISTORY_ITEMS);
  } catch (error) {
    logger.error({ err: error, guildId, songId: song?.id }, 'Failed to persist history entry.');
  }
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

async function startPlayback(player, currentSong) {
  try {
    const { audioInput } = await resolveStream(currentSong);

    await player.play(currentSong, audioInput);
  } catch (error) {
    player.skip();
    throw error;
  }
}

// O vídeo escolhido entra na fila como Song própria: o Downloader tenta a URL
// preferida e, se o yt-dlp falhar (restrição de idade, por exemplo), pode cair
// para as alternativas mantidas em `fallbackUrls`.
function toPreferredSong(song, video) {
  if (!video?.url) {
    return song;
  }

  const { alternateUrls, ...rest } = song;
  const fallbackUrls = [song.url, ...(alternateUrls ?? [])].filter((url) => url !== video.url);

  return new Song({
    ...rest,
    id: song.id,
    url: video.url,
    thumbnail: song.thumbnail || video.thumbnail,
    fallbackUrls,
  });
}

async function enqueueAndPlay(interaction, player, resolved) {
  const { guildId } = interaction;
  const { playlistName, songs } = resolved;
  const addedCount = queueService.addSongs(guildId, songs);

  if (addedCount === 0) {
    throw new SessionError(ERROR_CODES.QUEUE_FULL, QUEUE_FULL_ERROR);
  }

  queueService.promoteCurrent(guildId);

  const isIdle = !player.isBusy() && player.getState() === PLAYER_STATES.IDLE;
  const currentSong = isIdle ? player.getCurrentSong() : null;

  if (currentSong) {
    try {
      await startPlayback(player, currentSong);
    } catch (error) {
      if (player.getState() === PLAYER_STATES.IDLE && !player.isBusy()) {
        player.skip();
      }

      throw error;
    }
  }

  return buildPlayResult({ playlistName, songs, addedCount });
}

async function preparePlayer(interaction) {
  const channel = validateVoiceChannel(interaction);
  validateBotPermissions(channel);

  const { guildId } = interaction;
  const existing = getGuild(guildId)?.getPlayer();
  const player = existing ?? (await createSession(interaction, channel));

  if (existing) {
    validateVoiceState(interaction, getVoiceChannelId(guildId));
  }

  player.cancelIdleTimer();

  return player;
}

function playResolved(interaction, resolveSongsToPlay) {
  return withGuildLock(interaction.guildId, () =>
    guard(async () => {
      const player = await preparePlayer(interaction);
      const resolved = await resolveSongsToPlay();

      return enqueueAndPlay(interaction, player, resolved);
    }),
  );
}

export function play(interaction) {
  return playResolved(interaction, () => {
    const query = validateQuery(interaction.options.getString(PLAY_QUERY_OPTION_NAME));
    const source = interaction.options.getString(PLAY_SOURCE_OPTION_NAME) ?? SOURCE_AUTO;

    return resolveSongs(validatePlayInput(query), interaction.user.id, source);
  });
}

export function search(interaction) {
  return guard(async () => {
    const query = validateQuery(interaction.options.getString(SEARCH_QUERY_OPTION_NAME));
    const requested = interaction.options.getString(SEARCH_SOURCE_OPTION_NAME) ?? SOURCES.YOUTUBE;
    const source = resolveSearchSource(detectSource(query), requested);
    const results = await resolveSearchResults(query, interaction.user.id, source);

    return { ok: true, code: RESULT_CODES.SEARCH_RESULTS, source, query, results };
  });
}

// Guarda a busca para que o clique no menu saiba qual vídeo adicionar; o mesmo
// registro também serve de estado de erro para botões e menus.
export function registerSearchSelection(interaction, result, { customId }) {
  registerSelection(customId, interaction.user.id, {
    customId,
    stage: 'results',
    query: result.query,
    source: result.source,
    results: toMenuResults(result.results),
    errorState: { content: COMMAND_FAILURE_RESPONSE },
  });
}

export function registerSelection(customId, ownerId, record) {
  const timer = setTimeout(() => {
    discardSelection(customId);
  }, SEARCH_MENU_TIMEOUT_MS);

  timer.unref();
  pendingSelections.set(customId, { ownerId, ...record, claimed: false, timer });
}

export function discardSelection(customId) {
  const selection = pendingSelections.get(customId);

  if (!selection) {
    return;
  }

  clearTimeout(selection.timer);
  pendingSelections.delete(customId);
}

export function getSelection(customId) {
  return pendingSelections.get(customId) ?? null;
}

// `claimed` impede que dois cliques simultâneos no mesmo menu adicionem a música
// duas vezes; o estado é liberado pelo discard ao concluir a operação.
export function claimSelection(customId) {
  const selection = pendingSelections.get(customId);

  if (!selection || selection.claimed) {
    return false;
  }

  selection.claimed = true;

  return true;
}

export function releaseSelection(customId) {
  const selection = pendingSelections.get(customId);

  if (selection) {
    selection.claimed = false;
  }
}

export function updateSelection(customId, changes) {
  const selection = pendingSelections.get(customId);

  if (!selection) {
    return false;
  }

  // customId e ownerId identificam a seleção e não podem ser sobrescritos.
  const { customId: _customId, ownerId: _ownerId, timer: _timer, ...rest } = changes;

  Object.assign(selection, rest);

  return true;
}

export function playSong(interaction, song) {
  return playResolved(interaction, () => ({ playlistName: null, songs: [song] }));
}

// Campos usados só durante a busca/confirmação não entram na fila.
function withoutSearchFlags(song) {
  const { alternateUrls: _alternateUrls, ...rest } = song;

  return new Song(rest);
}

function getPreferredVideo(selection) {
  return (
    selection.results.find((result) => result.video.id === selection.preferredVideoId)?.video ??
    selection.results[0]?.video ??
    null
  );
}

function resolveSelectedSong(selection) {
  return toPreferredSong(
    withoutSearchFlags(selection.results[0].song),
    getPreferredVideo(selection),
  );
}

// O menu identifica cada opção pelo índice do resultado; o vídeo correspondente
// é o que efetivamente toca ao confirmar.
function toMenuResults(records) {
  return records.map((record, index) => ({
    song: record.song,
    video: record.video,
    value: `${SEARCH_RESULT_OPTION_VALUE}:${index}`,
  }));
}

function toConfirmSelection(selection, records) {
  const results = toMenuResults(records);
  const preferred = results[0]?.video.id ?? selection.preferredVideoId ?? null;

  return { ...selection, results, preferredVideoId: preferred };
}

// A confirmação só vale para o menu de resultados: o YouTube devolve a página de
// busca nos componentes, então os vídeos são lidos da API e o primeiro vira o
// vídeo padrão, que a reprodução usa mesmo se estiver restrito (o downloader cai
// para os próximos, e o serviço para o SoundCloud).
export function syncConfirmation(interaction, selection, customId) {
  return guard(async () => {
    const records =
      selection.source === SOURCES.YOUTUBE
        ? await syncSearchResults(selection.query, interaction.user.id)
        : [];
    const synced = records.length > 0 ? toConfirmSelection(selection, records) : selection;
    const confirmation = registerConfirmation(synced, customId);

    return { ok: confirmation !== null };
  });
}

// A confirmação é o mesmo registro de seleção com um customId próprio; só o
// menu de resultados original carrega o `stage: 'results'`.
function registerConfirmation(selection, customId) {
  registerSelection(customId, selection.ownerId, {
    ...selection,
    customId,
    stage: 'confirm',
    // O primeiro vídeo é o resultado principal da busca e a escolha padrão.
    preferredVideoId: selection.preferredVideoId ?? selection.results[0]?.video.id ?? null,
  });

  return getSelection(customId);
}

function buildSongs(selection) {
  return [resolveSelectedSong(selection)];
}

function getResultByValue(selection, value) {
  const index = Number(value?.split(':').at(-1));

  return selection.results[index] ?? null;
}

// A busca já está concluída: a fila recebe o vídeo escolhido pelo menu de
// confirmação, sem nova consulta às plataformas.
export function enqueueSelection(interaction, customId, selectedValue = null) {
  return withGuildLock(interaction.guildId, () =>
    guard(async () => {
      const selection = getSelection(customId);

      if (!selection) {
        throw new SessionError(ERROR_CODES.NO_RESULTS, NO_RESULTS_ERROR);
      }

      const selected = selectedValue ? getResultByValue(selection, selectedValue) : null;
      const songs = selected
        ? [toPreferredSong(withoutSearchFlags(selected.song), selected.video)]
        : buildSongs(selection);
      const player = await preparePlayer(interaction);
      const result = await enqueueAndPlay(interaction, player, {
        playlistName: null,
        songs,
      });

      discardSelection(customId);

      return result;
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

export function history(interaction) {
  return guard(async () => {
    const items = await historyService.get(interaction.guildId, MAX_HISTORY_ITEMS);
    return { ok: true, code: RESULT_CODES.HISTORY, items };
  });
}

export function historyClear(interaction) {
  return guard(async () => {
    await historyService.clear(interaction.guildId);
    return { ok: true, code: RESULT_CODES.HISTORY_CLEARED };
  });
}

function assertPlaylistName(name) {
  const normalized = typeof name === 'string' ? name.trim() : '';
  if (!normalized) {
    throw new SessionError(ERROR_CODES.INVALID_PLAYLIST_NAME, INVALID_PLAYLIST_NAME_ERROR);
  }
  return normalized;
}

export function playlistCreate(interaction, name) {
  return guard(async () => {
    const playlist = await playlistService.create(
      interaction.guildId,
      assertPlaylistName(name),
      interaction.user.id,
    );
    return { ok: true, code: RESULT_CODES.PLAYLIST_CREATED, playlist };
  });
}

export function playlistDelete(interaction, name) {
  return guard(async () => {
    const playlist = await playlistService.deletePlaylist(
      interaction.guildId,
      assertPlaylistName(name),
    );
    return { ok: true, code: RESULT_CODES.PLAYLIST_DELETED, playlist };
  });
}

export function playlistRename(interaction, name, newName) {
  return guard(async () => {
    const playlist = await playlistService.rename(
      interaction.guildId,
      assertPlaylistName(name),
      assertPlaylistName(newName),
    );
    return { ok: true, code: RESULT_CODES.PLAYLIST_RENAMED, playlist, oldName: name };
  });
}

export function playlistAddCurrent(interaction, name) {
  return guard(async () => {
    const player = getPlayer(interaction, { validateVoice: false });
    const current = player.getCurrentSong();
    if (!current) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }
    const playlist = await playlistService.addSong(
      interaction.guildId,
      assertPlaylistName(name),
      current,
    );
    return { ok: true, code: RESULT_CODES.PLAYLIST_SONG_ADDED, playlist, song: current };
  });
}

export function playlistRemoveSong(interaction, name, position) {
  return guard(async () => {
    const result = await playlistService.removeSong(
      interaction.guildId,
      assertPlaylistName(name),
      position,
    );
    return {
      ok: true,
      code: RESULT_CODES.PLAYLIST_SONG_REMOVED,
      playlist: result.playlist,
      song: result.song,
    };
  });
}

export function playlistList(interaction) {
  return guard(async () => {
    const playlists = await playlistService.getAll(interaction.guildId);
    return { ok: true, code: RESULT_CODES.PLAYLIST_LIST, playlists };
  });
}

export function playlistView(interaction, name) {
  return guard(async () => {
    const playlist = await playlistService.get(interaction.guildId, assertPlaylistName(name));
    if (!playlist) {
      throw new SessionError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
    }
    return { ok: true, code: RESULT_CODES.PLAYLIST_DETAILS, playlist };
  });
}

export function playlistPlay(interaction, name) {
  return withGuildLock(interaction.guildId, () =>
    guard(async () => {
      const playlist = await playlistService.get(interaction.guildId, assertPlaylistName(name));
      if (!playlist) {
        throw new SessionError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
      }
      const songs = playlist.songs.map(
        (record) => new Song({ ...record, addedAt: new Date(record.addedAt ?? Date.now()) }),
      );
      if (songs.length === 0) {
        throw new SessionError(ERROR_CODES.QUEUE_EMPTY, QUEUE_EMPTY_RESPONSE);
      }

      const player = await preparePlayer(interaction);
      const result = await enqueueAndPlay(interaction, player, {
        playlistName: playlist.name,
        songs,
      });
      return { ...result, code: RESULT_CODES.PLAYLIST_LOADED };
    }),
  );
}

function validateIdleTimeout(seconds) {
  const ms = Number(seconds) * 1000;
  if (!Number.isInteger(seconds) || ms < MIN_IDLE_TIMEOUT_MS || ms > MAX_IDLE_TIMEOUT_MS) {
    throw new SessionError(ERROR_CODES.INVALID_IDLE_TIMEOUT, INVALID_IDLE_TIMEOUT_ERROR);
  }
  return ms;
}

export function settingsView(interaction) {
  return guard(async () => {
    const settings = await settingsStorage.load(interaction.guildId);
    return { ok: true, code: RESULT_CODES.SETTINGS_VIEW, settings };
  });
}

export function settingsUpdate(interaction, changes) {
  return guard(async () => {
    const settings = await settingsStorage.update(interaction.guildId, changes);
    const player = getGuild(interaction.guildId)?.getPlayer();
    if (player) {
      if (Number.isInteger(changes.defaultVolume)) {
        player.setVolume(settings.defaultVolume);
      }
    }
    return { ok: true, code: RESULT_CODES.SETTINGS_UPDATED, settings };
  });
}

export function settingsSetVolume(interaction, level) {
  return guard(async () => {
    const value = validateVolumeLevel(level);
    return settingsUpdate(interaction, { defaultVolume: value });
  });
}

export function settingsSetIdle(interaction, seconds) {
  return guard(async () => {
    const idleTimeoutMs = validateIdleTimeout(seconds);
    return settingsUpdate(interaction, { idleTimeoutMs });
  });
}

export function hasSession(guildId) {
  return getGuild(guildId) !== null;
}
