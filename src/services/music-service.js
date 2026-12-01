import { MessageFlags } from 'discord.js';

import { Player } from '../audio/player.js';
import {
  AUDIO_FILTER_OPTION_NAME,
  COMMAND_FAILURE_RESPONSE,
  INVALID_QUEUE_POSITION_RESPONSE,
  INVALID_STATE_RESPONSE,
  LOOP_MODE_OPTION_NAME,
  NO_ACTIVE_PLAYER_RESPONSE,
  NO_CURRENT_SONG_RESPONSE,
  PLAY_QUERY_OPTION_NAME,
  PLAY_SOURCE_OPTION_NAME,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_MOVE_FROM_OPTION_NAME,
  QUEUE_MOVE_TO_OPTION_NAME,
  QUEUE_POSITION_OPTION_NAME,
  SEARCH_QUERY_OPTION_NAME,
  SEARCH_RESULT_OPTION_VALUE,
  SEARCH_SOURCE_OPTION_NAME,
  VOLUME_LEVEL_OPTION_NAME,
} from '../constants/commands.js';
import {
  AUDIO_FILTER_APPLIED_INFO,
  GUILD_SESSION_DESTROYED_INFO,
  INVALID_IDLE_TIMEOUT_ERROR,
  INVALID_PLAYLIST_NAME_ERROR,
  INVALID_QUEUE_POSITION_ERROR,
  NO_RESULTS_ERROR,
  NOW_PLAYING_CHANNEL_UNAVAILABLE_WARNING,
  NOW_PLAYING_SEND_FAILED_WARNING,
  PLAYBACK_ERROR,
  PLAYER_EVENT_HANDLER_FAILED_ERROR,
  PLAYLIST_NOT_FOUND_ERROR,
  PREVIOUS_SONG_UNAVAILABLE_ERROR,
  QUEUE_FULL_ERROR,
  SEARCH_SELECTION_FAILED_ERROR,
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
  PLAYER_EVENTS,
  PLAYER_STATES,
  QUEUE_DISPLAY_LIMIT,
  RESULT_CODES,
  SEARCH_MENU_TIMEOUT_MS,
  SEARCH_RESULTS_LIMIT,
  SOURCE_AUTO,
  SOURCES,
} from '../constants/settings.js';
import { resolve as resolveAudioInput } from '../download/downloader.js';
import { destroyGuild, ensureGuild, getGuild, getGuildChannelId } from '../models/guild.js';
import { Song } from '../models/song.js';
import {
  detectSource,
  resolveInput,
  resolveSearchSource,
  searchRecords,
} from '../sources/index.js';
import * as settingsStorage from '../storage/settings.js';
import { logger } from '../utils/logger.js';
import { validateVoiceChannel, validateVoiceState } from '../validators/channel.js';
import {
  validateAudioFilter,
  validateLoopMode,
  validateQuery,
  validateQueuePosition,
  validateUpcomingCount,
  validateVolumeLevel,
} from '../validators/command.js';
import { validateBotPermissions } from '../validators/permissions.js';
import { validatePlayInput } from '../validators/url.js';
import { getRuntimeStats } from './runtime-stats.js';
import { SessionError } from './session-errors.js';
import { guard } from './session-failure.js';
import { connect } from '../voice/join.js';
import { disconnect as disconnectVoice } from '../voice/leave.js';
import { getVoiceChannelId } from '../voice/state.js';
import { buildNowPlayingEmbed } from '../commands/music/response.js';
import * as historyService from './history-service.js';
import * as playlistService from './playlist-service.js';
import * as queueService from './queue-service.js';

const playLocks = new Map();
const pendingSelections = new Map();

function withGuildLock(guildId, operation) {
  const pending = playLocks.get(guildId) ?? Promise.resolve();
  const result = pending.then(operation, operation);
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

function getSessionGuildId(interaction) {
  return interaction.guildId ?? interaction.guild?.id ?? null;
}

function buildClientPayload(client) {
  const payload = { allowedMentions: { parse: [] } };

  // O botão de mensagens de falha (projetado para bots bot-verified) só é
  // adicionado quando o client suporta optar por participar.
  if (typeof client?.associateApplicationFaultsToChannel === 'function') {
    payload.flags = MessageFlags.SuppressNotifications;
    payload.associateApplicationFaultsToChannel = false;
  }

  return payload;
}

async function findTextChannel(textChannelId, client) {
  const cachedChannel = client?.channels?.cache?.get?.(textChannelId);

  if (cachedChannel?.isTextBased?.() === true) {
    return cachedChannel;
  }

  const fetchedChannel = await client?.channels?.fetch?.(textChannelId);

  if (!fetchedChannel?.isTextBased?.()) {
    throw new Error(NOW_PLAYING_CHANNEL_UNAVAILABLE_WARNING);
  }

  return fetchedChannel;
}

// O aviso é um embed discreto enviado apenas na faixa que inicia a sessão.
// Falhas de envio (permissão, canal removido) não interrompem a reprodução.
async function announceNowPlaying({ guildId, song }, session) {
  const textChannelId = getGuildChannelId(guildId);

  if (!textChannelId || session.announced || !getGuild(guildId)?.getPlayer()) {
    return;
  }

  try {
    const channel = await findTextChannel(textChannelId, session.client);

    await channel.send({
      embeds: [buildNowPlayingEmbed(song)],
      ...buildClientPayload(session.client),
    });
    session.announced = true;
  } catch (error) {
    logger.warn({ err: error, guildId, channelId: textChannelId }, NOW_PLAYING_SEND_FAILED_WARNING);
  }
}

async function registerHistoryEntry({ guildId, song, startedAt }) {
  try {
    await historyService.add(guildId, song, MAX_HISTORY_ITEMS, { playedAt: startedAt });
  } catch (error) {
    logger.error({ err: error, guildId, songId: song?.id }, 'Failed to persist history entry.');
  }
}

// Listeners rodam fora do fluxo do Player: uma falha é registrada no logger,
// nunca propagada para a reprodução.
function runPlayerEvent(guildId, event, operation) {
  Promise.resolve()
    .then(operation)
    .catch((error) =>
      logger.error({ err: error, event, guildId }, PLAYER_EVENT_HANDLER_FAILED_ERROR),
    );
}

// Os efeitos colaterais da reprodução vivem apenas aqui, como listeners dos
// eventos do Player; o Player não conhece histórico, guilds nem Discord.
function bindPlayerEvents(player, guild, client) {
  const session = { client, announced: false };

  player.on(PLAYER_EVENTS.SONG_STARTED, (payload) => {
    runPlayerEvent(guild.id, PLAYER_EVENTS.SONG_STARTED, () => registerHistoryEntry(payload));
    runPlayerEvent(guild.id, PLAYER_EVENTS.SONG_STARTED, () =>
      announceNowPlaying(payload, session),
    );
  });
  player.on(PLAYER_EVENTS.PLAYER_DESTROYED, ({ guildId }) => {
    runPlayerEvent(guildId, PLAYER_EVENTS.PLAYER_DESTROYED, () => destroyGuild(guildId));
  });
}

// O último canal de texto da sessão é a origem dos avisos de reprodução.
function saveGuildChannel(guildId, interaction) {
  if (guildId && interaction.channelId) {
    getGuild(guildId)?.setTextChannelId(interaction.channelId);
  }
}

async function createSession(interaction, channel) {
  const guildId = getSessionGuildId(interaction);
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
    volume: settings.defaultVolume,
    idleTimeoutMs: settings.idleTimeoutMs,
  });
  const guild = ensureGuild({ id: guildId, name: interaction.guild?.name ?? '' });

  guild.setPlayer(player);
  saveGuildChannel(guildId, interaction);
  bindPlayerEvents(player, guild, interaction.client ?? null);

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
    saveGuildChannel(guildId, interaction);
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

// `/move`: origem e destino são posições base-1 nas próximas da fila. As duas
// são validadas contra o tamanho atual antes de mover.
export function move(interaction) {
  return guard(() => {
    getPlayer(interaction);

    const { guildId } = interaction;
    const upcomingCount = queueService.getUpcomingCount(guildId);
    const from = validateQueuePosition(
      interaction.options.getInteger(QUEUE_MOVE_FROM_OPTION_NAME, true),
      upcomingCount,
    );
    const to = validateQueuePosition(
      interaction.options.getInteger(QUEUE_MOVE_TO_OPTION_NAME, true),
      upcomingCount,
    );
    const song = queueService.moveUpcoming(guildId, from, to);

    if (!song) {
      throw new SessionError(ERROR_CODES.INVALID_QUEUE_POSITION, INVALID_QUEUE_POSITION_ERROR);
    }

    return { ok: true, code: RESULT_CODES.QUEUE_MOVED, song, from, to };
  });
}

// `/previous`: recoloca a última faixa do histórico da sessão e a toca. A faixa
// interrompida retorna para o topo das próximas pela própria Queue.
export function previous(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    // O Player consome o histórico da própria Queue; a verificação prévia
    // evita interromper a faixa atual quando não há anterior.
    if (!queueService.getPreviousSong(interaction.guildId)) {
      throw new SessionError(
        ERROR_CODES.PREVIOUS_SONG_UNAVAILABLE,
        PREVIOUS_SONG_UNAVAILABLE_ERROR,
      );
    }

    player.cancelIdleTimer();

    const song = player.replayPrevious();

    if (!song) {
      throw new SessionError(
        ERROR_CODES.PREVIOUS_SONG_UNAVAILABLE,
        PREVIOUS_SONG_UNAVAILABLE_ERROR,
      );
    }

    return { ok: true, code: RESULT_CODES.QUEUE_PREVIOUS, song };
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

export function filter(interaction) {
  return guard(() => {
    const preset = validateAudioFilter(
      interaction.options.getString(AUDIO_FILTER_OPTION_NAME, true),
    );
    const player = getPlayer(interaction);
    const applied = player.setFilter(preset);

    logger.info({ guildId: interaction.guildId, filter: applied }, AUDIO_FILTER_APPLIED_INFO);

    return { ok: true, code: RESULT_CODES.FILTER_APPLIED, filter: applied };
  });
}

export async function stats() {
  return guard(async () => {
    const snapshot = await getRuntimeStats();

    return { ok: true, code: RESULT_CODES.STATS, stats: snapshot };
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

// O destroy do Player anuncia PLAYER_DESTROYED, então o estado da guild é
// removido pelo listener; aqui só garantimos a limpeza se nada existia.
export function disconnect(guildId) {
  const player = getGuild(guildId)?.getPlayer();

  if (!player) {
    destroyGuild(guildId);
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

// Ciclo de vida da guild (guildDelete): destrói o Player, encerra os processos
// filhos da faixa atual (yt-dlp/FFmpeg via destroy do recurso), desconecta da
// call e remove o estado da guild da memória.
export function destroySession(guildId) {
  const destroyed = disconnect(guildId);

  playLocks.delete(guildId);
  logger.info({ guildId, destroyed }, GUILD_SESSION_DESTROYED_INFO);

  return destroyed;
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

// `/playlist salvar`: a fila inteira da sessão ativa (faixa atual + próximas)
// vira uma playlist; sem `sobrescrever` as faixas são anexadas à playlist
// existente, com `sobrescrever` o conteúdo é substituído.
export function playlistSave(interaction, name, overwrite = false) {
  return guard(async () => {
    getPlayer(interaction, { validateVoice: false });

    const { guildId } = interaction;
    const songs = queueService.getAllSongs(guildId);
    const { playlist, added, overwritten } = await playlistService.saveFromQueue(
      guildId,
      assertPlaylistName(name),
      songs,
      { overwrite, createdBy: interaction.user.id },
    );

    return {
      ok: true,
      code: RESULT_CODES.PLAYLIST_SAVED,
      playlist,
      count: added,
      overwritten,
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
