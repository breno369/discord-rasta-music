import { MessageFlags } from 'discord.js';

import { Player } from '../audio/player.js';
import {
  AUDIO_FILTER_OPTION_NAME,
  AUDIO_FILTER_SPEED_OPTION_NAME,
  ANNOUNCE_ENABLED_OPTION_NAME,
  AUTOPLAY_ENABLED_RESPONSE,
  AUTOPLAY_DISABLED_RESPONSE,
  ANNOUNCE_DISABLED_RESPONSE,
  ANNOUNCE_ENABLED_RESPONSE,
  CHANNEL_MENTION_TEMPLATE,
  COMMAND_FAILURE_RESPONSE,
  FIRSTPLAY_QUERY_OPTION_NAME,
  FIRSTPLAY_SOURCE_OPTION_NAME,
  FORWARD_SECONDS_OPTION_NAME,
  INVALID_QUEUE_POSITION_RESPONSE,
  INVALID_STATE_RESPONSE,
  LOOP_MODE_OPTION_NAME,
  NO_ACTIVE_PLAYER_RESPONSE,
  NO_CURRENT_SONG_RESPONSE,
  PANEL_EMPTY_DESCRIPTION,
  PANEL_NO_SESSION_RESPONSE,
  PLAY_QUERY_OPTION_NAME,
  PLAY_SOURCE_OPTION_NAME,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_MOVE_FROM_OPTION_NAME,
  QUEUE_MOVE_TO_OPTION_NAME,
  QUEUE_POSITION_OPTION_NAME,
  QUEUE_SKIPTO_POSITION_OPTION_NAME,
  REWIND_SECONDS_OPTION_NAME,
  SEARCH_QUERY_OPTION_NAME,
  SEARCH_RESULT_OPTION_VALUE,
  SEARCH_SOURCE_OPTION_NAME,
  SEEK_TIME_OPTION_NAME,
  SLEEP_TIMER_EXPIRED_RESPONSE,
  SLEEPTIMER_MINUTES_OPTION_NAME,
  TWENTY_FOUR_SEVEN_DISABLED_RESPONSE,
  TWENTY_FOUR_SEVEN_ENABLED_RESPONSE,
  VOLUME_LEVEL_OPTION_NAME,
} from '../constants/commands.js';
import {
  AUDIO_FILTER_APPLIED_INFO,
  AUTOPLAY_NO_RECOMMENDATION_WARNING,
  AUTOPLAY_QUEUED_INFO,
  AUTOPLAY_TOGGLED_INFO,
  CHANNEL_ALREADY_RESTRICTED_ERROR,
  CHANNEL_NOT_ALLOWED_ERROR,
  CHANNEL_NOT_RESTRICTED_ERROR,
  DIRECT_MESSAGE_FAILED_ERROR,
  DIRECT_MESSAGE_SENT_INFO,
  GUILD_SESSION_DESTROYED_INFO,
  GUILD_SETTINGS_UNAVAILABLE_WARNING,
  IDLE_EXPIRY_AUTOLEAVE_SKIPPED_INFO,
  INVALID_AUDIO_FILTER_ERROR,
  INVALID_CHANNEL_ERROR,
  INVALID_IDLE_TIMEOUT_ERROR,
  INVALID_PLAYLIST_NAME_ERROR,
  INVALID_QUEUE_POSITION_ERROR,
  INVALID_SEEK_TIME_ERROR,
  NO_RESULTS_ERROR,
  NOW_PLAYING_CHANNEL_UNAVAILABLE_WARNING,
  NOW_PLAYING_SEND_FAILED_WARNING,
  PANEL_SEND_FAILED_WARNING,
  PLAYBACK_ERROR,
  PLAYER_EVENT_HANDLER_FAILED_ERROR,
  PLAYLIST_NOT_FOUND_ERROR,
  PREVIOUS_SONG_UNAVAILABLE_ERROR,
  QUEUE_DUPLICATES_REMOVED_INFO,
  QUEUE_FULL_ERROR,
  QUEUE_SKIPPED_TO_INFO,
  RESTRICTED_CHANNELS_EMPTY_ERROR,
  RESTRICTED_CHANNELS_LOAD_FAILED_WARNING,
  RESTRICTED_CHANNELS_UPDATED_INFO,
  SEEK_APPLIED_INFO,
  SEEK_FAILED_ERROR,
  SEEK_OUT_OF_BOUNDS_ERROR,
  SLEEP_TIMER_CANCELLED_INFO,
  SLEEP_TIMER_EXPIRED_INFO,
  SLEEP_TIMER_SCHEDULED_INFO,
  TRACK_INSERTED_INFO,
  TRACK_REPLAYED_INFO,
  TWENTY_FOUR_SEVEN_TOGGLED_INFO,
  ANNOUNCE_TOGGLED_INFO,
  SEARCH_SELECTION_FAILED_ERROR,
  SOURCE_RESOLUTION_ERROR,
  STREAM_RESOLUTION_ERROR,
  UNSUPPORTED_SOURCE_ERROR,
  VOICE_CONNECTION_ERROR,
} from '../constants/errors.js';
import {
  AUDIO_FILTERS,
  AUTOPLAY_CANDIDATE_LIMIT,
  AUTOPLAY_QUERY_TEMPLATE,
  AUTOPLAY_SESSION_HISTORY_DEPTH,
  DEFAULT_ANNOUNCE_NOW_PLAYING,
  DEFAULT_AUTOPLAY,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_PLAYBACK_SPEED,
  DEFAULT_TWENTY_FOUR_SEVEN,
  DEFAULT_VOLUME,
  DEFAULT_SEEK_SECONDS,
  ERROR_CODES,
  LOOP_MODES,
  MAX_HISTORY_ITEMS,
  MAX_IDLE_TIMEOUT_MS,
  MAX_PLAYBACK_SPEED,
  MILLISECONDS_PER_MINUTE,
  MILLISECONDS_PER_SECOND,
  MIN_IDLE_TIMEOUT_MS,
  MIN_PLAYBACK_SPEED,
  MIN_SHUFFLE_TRACKS,
  MIN_SEEK_TOLERANCE_MS,
  PANEL_ACTION_LOOP,
  PANEL_ACTION_PAUSE_RESUME,
  PANEL_ACTION_SHUFFLE,
  PANEL_ACTION_SKIP,
  PANEL_ACTION_STOP,
  PLAYER_EVENTS,
  PLAYER_STATES,
  QUEUE_DISPLAY_LIMIT,
  QUEUE_EMPTY_REASON_FINISHED,
  RESULT_CODES,
  SEARCH_MENU_TIMEOUT_MS,
  SEARCH_RESULTS_LIMIT,
  SLEEP_TIMER_OFF_MINUTES,
  SOURCE_AUTO,
  SOURCES,
} from '../constants/settings.js';
import { resolve as resolveAudioInput } from '../download/downloader.js';
import { destroyGuild, ensureGuild, getGuild, getGuildChannelId } from '../models/guild.js';
import { Song } from '../models/song.js';
import {
  detectSource,
  pickRecommendation,
  resolveInput,
  resolveSearchSource,
  searchMany,
  searchRecords,
} from '../sources/index.js';
import * as settingsStorage from '../storage/settings.js';
import { logger } from '../utils/logger.js';
import { formatSeekTime, parseSeekTime } from '../utils/time.js';
import { validateVoiceChannel, validateVoiceState } from '../validators/channel.js';
import {
  ValidationError,
  validateAudioFilter,
  validateLoopMode,
  validateQuery,
  validateQueuePosition,
  validateSleepTimer,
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
import {
  buildGrabEmbed,
  buildMusicPanelPayload,
  buildNowPlayingEmbed,
} from '../commands/music/response.js';
import { normalizePlaybackSpeed } from '../audio/filters.js';
import * as historyService from './history-service.js';
import * as playlistService from './playlist-service.js';
import * as queueService from './queue-service.js';
import { formatTemplate } from '../utils/format.js';

const playLocks = new Map();
const pendingSelections = new Map();
// `setTimeout` por guild do `/sleeptimer`; removido no fim da sessão.
const sleepTimers = new Map();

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

function getSettingsDefaults() {
  return {
    defaultVolume: DEFAULT_VOLUME,
    idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS,
    twentyFourSeven: DEFAULT_TWENTY_FOUR_SEVEN,
    autoplay: DEFAULT_AUTOPLAY,
    announceNowPlaying: DEFAULT_ANNOUNCE_NOW_PLAYING,
    allowedTextChannelIds: [],
  };
}

async function getGuildSettings(guildId) {
  try {
    return await settingsStorage.load(guildId);
  } catch (error) {
    logger.error({ err: error, guildId }, GUILD_SETTINGS_UNAVAILABLE_WARNING);
    return getSettingsDefaults();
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

  if (
    !textChannelId ||
    session.announced ||
    session.settings.announceNowPlaying === false ||
    !getGuild(guildId)?.getPlayer()
  ) {
    return;
  }

  try {
    if (session.panelChannelId === textChannelId && session.panel) {
      // O painel já está no canal: o aviso vira a troca do embed nele, sem uma
      // nova mensagem a cada sessão.
      const edited = await session.panel
        .edit({ embeds: [buildNowPlayingEmbed(song)] })
        .catch((error) => {
          logger.warn(
            { err: error, guildId, channelId: textChannelId },
            NOW_PLAYING_SEND_FAILED_WARNING,
          );

          return null;
        });

      session.panel = edited ?? session.panel;
    } else {
      const channel = await findTextChannel(textChannelId, session.client);

      await channel.send({
        embeds: [buildNowPlayingEmbed(song)],
        ...buildClientPayload(session.client),
      });
    }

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

// A recomendação parte do áudio tocado; a busca é "<artista/título> mix" e só a
// primeira que não casa com o histórico recente da sessão é enfileirada. Sem
// faixa de referência (`song` ausente ou sem título/artista), retorna `null`
// em vez de lançar `TypeError`.
export function buildRecommendationQuery(song) {
  if (!song) {
    return null;
  }

  const title = song.title || song.author || '';

  if (typeof title !== 'string' || title.trim() === '') {
    return null;
  }

  return formatTemplate(AUTOPLAY_QUERY_TEMPLATE, { title: title.trim() }).trim();
}

// Última faixa da sessão como fallback quando o evento não traz `song`: primeiro
// a guardada na sessão, depois o último item do histórico da fila.
function lastPlayedSong(guildId, session) {
  return session.lastSong ?? queueService.getPreviousSong(guildId) ?? null;
}

// Listener do PLAYER_EVENTS.QUEUE_EMPTY, chamado só quando a fila vaziou no fim
// natural da música; `/stop` e `/sleeptimer` marcam o stop antes.
async function autoplayRecommendation({ guildId, song }, session) {
  const { player } = session;

  if (!player || !getGuild(guildId)?.getPlayer() || !session.settings.autoplay) {
    return;
  }

  const query = buildRecommendationQuery(song ?? lastPlayedSong(guildId, session));

  if (query === null || query === '') {
    return;
  }

  await withGuildLock(guildId, async () => {
    if (!getGuild(guildId)?.getPlayer() || queueService.getUpcomingCount(guildId) > 0) {
      return;
    }

    const candidates = await searchMany(query, null, AUTOPLAY_CANDIDATE_LIMIT);
    const recentTitles = queueService
      .getHistory(guildId)
      .slice(-AUTOPLAY_SESSION_HISTORY_DEPTH)
      .map((recent) => recent.title);
    const record = pickRecommendation(candidates, recentTitles);

    if (!record) {
      logger.warn({ guildId, query }, AUTOPLAY_NO_RECOMMENDATION_WARNING);
      return;
    }

    queueService.addFirst(guildId, record);
    player.resetUserStop();
    logger.info({ guildId, songId: record.id }, AUTOPLAY_QUEUED_INFO);
  });
}

// Os efeitos colaterais da reprodução vivem apenas aqui, como listeners dos
// eventos do Player; o Player não conhece histórico, guilds nem Discord.
// A sessão carrega a cópia das configurações usada pelos avisos: mudanças em
// `/announce` e `/autoplay` atualizam essa cópia imediatamente.
function bindPlayerEvents(player, session, client) {
  const { guildId } = session;

  Object.assign(session, { player, client, announced: false, lastSong: null });

  player.on(PLAYER_EVENTS.SONG_STARTED, (payload) => {
    // Guarda a última faixa tocada na sessão: o autoplay a usa quando o
    // `QUEUE_EMPTY` não carrega a faixa de referência.
    session.lastSong = payload.song ?? session.lastSong;
    runPlayerEvent(guildId, PLAYER_EVENTS.SONG_STARTED, () => registerHistoryEntry(payload));
    runPlayerEvent(guildId, PLAYER_EVENTS.SONG_STARTED, () => announceNowPlaying(payload, session));
  });
  player.on(PLAYER_EVENTS.QUEUE_EMPTY, (payload) => {
    if (payload.reason !== QUEUE_EMPTY_REASON_FINISHED) {
      return;
    }

    const song = payload.song ?? lastPlayedSong(guildId, session);

    runPlayerEvent(guildId, PLAYER_EVENTS.QUEUE_EMPTY, () =>
      autoplayRecommendation({ ...payload, song }, session),
    );
  });
  player.on(PLAYER_EVENTS.PLAYER_DESTROYED, ({ guildId: destroyedGuildId }) => {
    runPlayerEvent(destroyedGuildId, PLAYER_EVENTS.PLAYER_DESTROYED, () => {
      clearSleepTimer(destroyedGuildId);
      destroyGuild(destroyedGuildId);
    });
  });
}

// O último canal de texto da sessão é a origem dos avisos de reprodução.
function saveGuildChannel(guildId, interaction) {
  if (guildId && interaction.channelId) {
    getGuild(guildId)?.setTextChannelId(interaction.channelId);
  }
}

// O modo 24/7 mantém a conexão sem o timer de inatividade; o valor é lido da
// cópia da sessão, então o `/247` vale no próximo vencimento do timer.
function shouldExpireSession(session) {
  if (!session.settings.twentyFourSeven) {
    return true;
  }

  logger.info({ guildId: session.guildId }, IDLE_EXPIRY_AUTOLEAVE_SKIPPED_INFO);

  return false;
}

async function createSession(interaction, channel) {
  const guildId = getSessionGuildId(interaction);
  const onExpire = () => disconnect(guildId);
  const session = { guildId, settings: await getGuildSettings(guildId) };

  try {
    await connect(channel, { onDisconnect: onExpire });
  } catch (error) {
    throw new SessionError(ERROR_CODES.VOICE_FAILED, VOICE_CONNECTION_ERROR, error);
  }

  const player = new Player({
    guildId,
    resolveStream,
    onExpire,
    shouldExpire: () => shouldExpireSession(session),
    volume: session.settings.defaultVolume,
    idleTimeoutMs: session.settings.idleTimeoutMs,
  });
  const guild = ensureGuild({ id: guildId, name: interaction.guild?.name ?? '' });

  guild.setPlayer(player);
  guild.setSession(session);
  saveGuildChannel(guildId, interaction);
  bindPlayerEvents(player, session, interaction.client ?? null);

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

// `/firstplay` entra no topo das próximas (`insertFirst`); as demais entram no
// fim. Nos dois casos a faixa só vira atual quando nada está tocando.
function enqueueSongs(guildId, songs, { insertFirst = false } = {}) {
  if (!insertFirst) {
    return queueService.addSongs(guildId, songs);
  }

  return songs.reduce(
    (added, song) => added + (queueService.addFirst(guildId, song) > 0 ? 1 : 0),
    0,
  );
}

async function enqueueAndPlay(interaction, player, resolved) {
  const { guildId } = interaction;
  const { playlistName, songs, insertFirst = false } = resolved;
  const addedCount = enqueueSongs(guildId, songs, { insertFirst });

  if (addedCount === 0) {
    throw new SessionError(ERROR_CODES.QUEUE_FULL, QUEUE_FULL_ERROR);
  }

  const wasIdle = !player.isBusy() && player.getState() === PLAYER_STATES.IDLE;

  queueService.promoteCurrent(guildId);

  const currentSong = wasIdle ? player.getCurrentSong() : null;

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

  return { ...buildPlayResult({ playlistName, songs, addedCount }), wasIdle };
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
      const result = await enqueueAndPlay(interaction, player, resolved);

      // Com algo tocando, o `/firstplay` só enfileira: a resposta é a de faixa
      // inserida no topo, e não a de música em reprodução.
      if (resolved.insertFirst && !result.wasIdle && result.code === RESULT_CODES.PLAY_ADDED) {
        logger.info({ guildId: interaction.guildId, songId: result.song?.id }, TRACK_INSERTED_INFO);

        return { ok: true, code: RESULT_CODES.TRACK_INSERTED, song: result.song };
      }

      return result;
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
      player.stopUserInitiated();
    } catch (error) {
      throw new SessionError(ERROR_CODES.PLAYBACK_FAILED, PLAYBACK_ERROR, error);
    } finally {
      disconnect(interaction.guildId);
    }

    return { ok: true, code: RESULT_CODES.STOPPED };
  });
}

// ---------------------------------------------------------------------------
// `/sleeptimer`: um `setTimeout` por guild, limpo quando a sessão termina. O
// disparo para a reprodução como um stop do usuário (o autoplay não reabre a
// fila) e só emite o aviso se o player ainda existir.
function clearSleepTimer(guildId) {
  const timer = sleepTimers.get(guildId);

  if (!timer) {
    return false;
  }

  clearTimeout(timer);
  sleepTimers.delete(guildId);

  return true;
}

async function notifySleepTimerExpired(client, guildId, textChannelId) {
  if (!textChannelId) {
    return;
  }

  try {
    const channel = await findTextChannel(textChannelId, client);

    await channel.send({ content: SLEEP_TIMER_EXPIRED_RESPONSE, ...buildClientPayload(client) });
  } catch (error) {
    logger.warn({ err: error, guildId, channelId: textChannelId }, NOW_PLAYING_SEND_FAILED_WARNING);
  }
}

function expireSleepTimer(guildId, client) {
  sleepTimers.delete(guildId);

  const player = getGuild(guildId)?.getPlayer();

  if (!player) {
    return;
  }

  const textChannelId = getGuildChannelId(guildId);

  try {
    player.stopUserInitiated();
  } catch (error) {
    logger.error({ err: error, guildId }, PLAYBACK_ERROR);
  }

  disconnect(guildId);
  logger.info({ guildId }, SLEEP_TIMER_EXPIRED_INFO);
  void notifySleepTimerExpired(client, guildId, textChannelId);
}

function scheduleSleepTimer(guildId, minutes, client) {
  clearSleepTimer(guildId);

  const timer = setTimeout(
    () => expireSleepTimer(guildId, client),
    minutes * MILLISECONDS_PER_MINUTE,
  );

  sleepTimers.set(guildId, timer);

  return timer;
}

export function sleepTimer(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);
    const minutes = validateSleepTimer(
      interaction.options.getInteger(SLEEPTIMER_MINUTES_OPTION_NAME, true),
    );
    const { guildId } = interaction;

    if (minutes === SLEEP_TIMER_OFF_MINUTES) {
      clearSleepTimer(guildId);
      logger.info({ guildId }, SLEEP_TIMER_CANCELLED_INFO);

      return { ok: true, code: RESULT_CODES.SLEEP_TIMER_CANCELLED };
    }

    scheduleSleepTimer(guildId, minutes, interaction.client ?? null);
    // O `/sleeptimer` vale também no modo 24/7: o timer de inatividade não
    // pode encerrar a sessão antes do horário pedido.
    player.cancelIdleTimer();
    logger.info({ guildId, minutes }, SLEEP_TIMER_SCHEDULED_INFO);

    return { ok: true, code: RESULT_CODES.SLEEP_TIMER_SET, minutes };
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

// `/skipto`: posição base-1 contando a atual; as próximas anteriores à alvo são
// descartadas e a faixa pedida toca em seguida.
export function skipTo(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);

    if (!player.getCurrentSong()) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }

    const { guildId } = interaction;
    const position = validateQueuePosition(
      interaction.options.getInteger(QUEUE_SKIPTO_POSITION_OPTION_NAME, true),
      queueService.getAllSongs(guildId).length,
    );
    const skipped = queueService.countSkipped(position);
    const song = queueService.skipToPosition(guildId, position);

    if (!song) {
      throw new SessionError(ERROR_CODES.INVALID_QUEUE_POSITION, INVALID_QUEUE_POSITION_ERROR);
    }

    player.cancelIdleTimer();
    player.skip();

    logger.info({ guildId, position, skipped }, QUEUE_SKIPPED_TO_INFO);

    return { ok: true, code: RESULT_CODES.QUEUE_SKIPPED_TO, song, position, skipped };
  });
}

export function removeDuplicates(interaction) {
  return guard(() => {
    getPlayer(interaction);

    const { guildId } = interaction;
    const count = queueService.removeDuplicates(guildId);

    logger.info({ guildId, count }, QUEUE_DUPLICATES_REMOVED_INFO);

    return { ok: true, code: RESULT_CODES.QUEUE_DUPLICATES_REMOVED, count };
  });
}

// `/replay`: recomeça a faixa atual do zero, sem touch no histórico.
export function replay(interaction) {
  return guard(() => {
    const player = getPlayer(interaction);
    const song = player.replay();

    if (!song) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }

    logger.info({ guildId: interaction.guildId, songId: song.id }, TRACK_REPLAYED_INFO);

    return { ok: true, code: RESULT_CODES.TRACK_REPLAYED, song };
  });
}

// `/firstplay`: a música entra no topo das próximas e toca logo depois da atual;
// sem nada tocando, vira a faixa atual como no `/play`.
export function firstPlay(interaction) {
  return playResolved(interaction, async () => {
    const query = validateQuery(interaction.options.getString(FIRSTPLAY_QUERY_OPTION_NAME));
    const source = interaction.options.getString(FIRSTPLAY_SOURCE_OPTION_NAME) ?? SOURCE_AUTO;
    const resolved = await resolveSongs(validatePlayInput(query), interaction.user.id, source);
    const songs = resolved.songs.slice(0, 1);

    return {
      playlistName: resolved.playlistName,
      songs,
      insertFirst: songs.length > 0,
    };
  });
}

function buildNowPlayingResult(player) {
  const song = player.getCurrentSong();

  if (!song) {
    throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
  }

  return {
    ok: true,
    code: RESULT_CODES.NOW_PLAYING,
    song,
    positionMs: player.getPlaybackPositionMs(),
    volume: player.getVolume(),
    loopMode: player.getLoopMode(),
    filter: player.getFilter(),
    speed: player.getSpeed(),
    paused: player.getState() === PLAYER_STATES.PAUSED,
  };
}

export function nowPlaying(interaction) {
  return guard(() => buildNowPlayingResult(getPlayer(interaction)));
}

// `/grab`: a música atual vai para o direct message de quem pediu. DM fechada é
// um erro de domínio, respondido na interação sem derrubar a reprodução.
export function grab(interaction) {
  return guard(async () => {
    const player = getPlayer(interaction, { validateVoice: false });
    const result = buildNowPlayingResult(player);
    const { user } = interaction;

    try {
      await user.send({ embeds: [buildGrabEmbed(result.song, user)] });
    } catch (error) {
      logger.warn(
        { err: error, guildId: interaction.guildId, userId: user.id },
        DIRECT_MESSAGE_FAILED_ERROR,
      );

      throw new SessionError(ERROR_CODES.DIRECT_MESSAGE_FAILED, DIRECT_MESSAGE_FAILED_ERROR, error);
    }

    logger.info({ guildId: interaction.guildId, userId: user.id }, DIRECT_MESSAGE_SENT_INFO);

    return { ok: true, code: RESULT_CODES.TRACK_GRABBED, song: result.song };
  });
}

// Sem duração conhecida (ex.: transmissão ao vivo) o limite é a própria posição
// pedida; com duração, o tempo nunca ultrapassa o fim da faixa.
function resolveSeekPosition(player, requestedSeconds) {
  const song = player.getCurrentSong();
  const duration = Number(song?.duration) > 0 ? Number(song.duration) : null;
  const limit = duration ?? requestedSeconds;
  const seconds = Math.min(Math.max(0, requestedSeconds), limit);

  return { song, seconds, duration: duration ?? 0 };
}

function buildSeekResult(song, seconds, positionMs) {
  return {
    ok: true,
    code: RESULT_CODES.SEEKED,
    song,
    seconds,
    positionMs,
    duration: Number(song?.duration) > 0 ? Number(song.duration) : 0,
    time: formatSeekTime(seconds),
  };
}

// Reiniciar o FFmpeg para o mesmo ponto (ou praticamente sobre ele) só abriria
// uma pausa: nesse caso a posição atual é mantida.
function isNearPosition(player, seconds) {
  return (
    Math.abs(seconds * MILLISECONDS_PER_SECOND - player.getPlaybackPositionMs()) <
    MIN_SEEK_TOLERANCE_MS
  );
}

function seekTo(interaction, requestedSeconds) {
  const player = getPlayer(interaction);
  const { song, seconds } = resolveSeekPosition(player, requestedSeconds);

  if (isNearPosition(player, seconds)) {
    return buildSeekResult(song, seconds, player.getPlaybackPositionMs());
  }

  if (!player.seek(seconds)) {
    throw new SessionError(ERROR_CODES.SEEK_FAILED, SEEK_FAILED_ERROR);
  }

  logger.info({ guildId: interaction.guildId, seconds }, SEEK_APPLIED_INFO);

  return buildSeekResult(song, seconds, seconds * MILLISECONDS_PER_SECOND);
}

// `/seek`: tempo absoluto em `mm:ss`, `hh:mm:ss` ou segundos.
export function seek(interaction) {
  return guard(() => {
    const tempo = interaction.options.getString(SEEK_TIME_OPTION_NAME, true);
    const parsed = parseSeekTime(tempo);

    if (parsed === null) {
      throw new SessionError(ERROR_CODES.INVALID_SEEK_TIME, INVALID_SEEK_TIME_ERROR);
    }

    const player = getPlayer(interaction);
    const song = player.getCurrentSong();

    if (!song) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }

    if (Number(song.duration) > 0 && parsed > song.duration) {
      throw new SessionError(ERROR_CODES.SEEK_OUT_OF_BOUNDS, SEEK_OUT_OF_BOUNDS_ERROR);
    }

    return seekTo(interaction, parsed);
  });
}

function validateSeekOffset(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    throw new SessionError(ERROR_CODES.INVALID_SEEK_TIME, INVALID_SEEK_TIME_ERROR);
  }

  return seconds;
}

// `/forward` e `/rewind` deslocam a posição atual; o resultado leva o novo tempo
// no embed e o tanto (em segundos) que a resposta anuncia.
function offsetSeek(interaction, { optionName, direction }) {
  return guard(() => {
    const player = getPlayer(interaction);
    const song = player.getCurrentSong();

    if (!song) {
      throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, NO_CURRENT_SONG_RESPONSE);
    }

    const offset = validateSeekOffset(
      interaction.options.getInteger(optionName) ?? DEFAULT_SEEK_SECONDS,
    );
    const currentSeconds = player.getPlaybackPositionMs() / MILLISECONDS_PER_SECOND;
    const result = seekTo(interaction, Math.max(0, currentSeconds + direction * offset));

    return { ...result, amount: offset };
  });
}

export function forward(interaction) {
  return offsetSeek(interaction, { optionName: FORWARD_SECONDS_OPTION_NAME, direction: 1 });
}

export function rewind(interaction) {
  return offsetSeek(interaction, { optionName: REWIND_SECONDS_OPTION_NAME, direction: -1 });
}

export function loop(interaction) {
  return guard(() => {
    const mode = validateLoopMode(interaction.options.getString(LOOP_MODE_OPTION_NAME, true));
    const player = getPlayer(interaction);

    player.setLoopMode(mode);

    return { ok: true, code: RESULT_CODES.LOOP_SET, mode };
  });
}

function validatePlaybackSpeed(speed) {
  if (!Number.isFinite(speed) || speed < MIN_PLAYBACK_SPEED || speed > MAX_PLAYBACK_SPEED) {
    throw new SessionError(ERROR_CODES.INVALID_AUDIO_FILTER, INVALID_AUDIO_FILTER_ERROR);
  }

  return normalizePlaybackSpeed(speed);
}

// A velocidade vem da opção numérica; sem ela, o preset "Velocidade" volta ao
// padrão e os demais mantêm a velocidade atual (1x por padrão).
export function filter(interaction) {
  return guard(() => {
    const preset = validateAudioFilter(
      interaction.options.getString(AUDIO_FILTER_OPTION_NAME, true),
    );
    const player = getPlayer(interaction);
    const optionSpeed = interaction.options.getNumber(AUDIO_FILTER_SPEED_OPTION_NAME);
    const speed =
      optionSpeed === null || optionSpeed === undefined
        ? preset === AUDIO_FILTERS.SPEED
          ? DEFAULT_PLAYBACK_SPEED
          : player.getSpeed()
        : validatePlaybackSpeed(optionSpeed);
    // O preset e a velocidade são aplicados juntos: o filtro é reaplicado na
    // posição atual, sem voltar a faixa para o começo.
    const applied = player.setFilter(preset, { speed });

    logger.info(
      { guildId: interaction.guildId, filter: applied.filter, speed: applied.speed },
      AUDIO_FILTER_APPLIED_INFO,
    );

    return { ok: true, code: RESULT_CODES.FILTER_APPLIED, ...applied };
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

// ---------------------------------------------------------------------------
// Automações por guild: cada mudança é persistida e aplicada na sessão ativa,
// sem derrubar a reprodução.

// ---------------------------------------------------------------------------
// Automações por guild: cada mudança é persistida e aplicada na sessão ativa,
// sem derrubar a reprodução.

// A cópia da sessão reflete a configuração sem esperar o próximo `/play`.
function applySessionSettings(guildId, changes) {
  const session = getGuild(guildId)?.getSession();

  if (session) {
    Object.assign(session.settings, changes);
  }
}

export function autoplay(interaction) {
  return guard(async () => {
    const { guildId } = interaction;
    const { autoplay: current } = await getGuildSettings(guildId);
    const enabled = !current;

    await settingsStorage.update(guildId, { autoplay: enabled });
    applySessionSettings(guildId, { autoplay: enabled });
    logger.info({ guildId, enabled }, AUTOPLAY_TOGGLED_INFO);

    return {
      ok: true,
      code: RESULT_CODES.AUTOPLAY_TOGGLED,
      enabled,
      message: enabled ? AUTOPLAY_ENABLED_RESPONSE : AUTOPLAY_DISABLED_RESPONSE,
    };
  });
}

export function twentyFourSeven(interaction) {
  return guard(async () => {
    const { guildId } = interaction;
    const { twentyFourSeven: current } = await getGuildSettings(guildId);
    const enabled = !current;

    await settingsStorage.update(guildId, { twentyFourSeven: enabled });
    applySessionSettings(guildId, { twentyFourSeven: enabled });
    // Ligar o 24/7 cancela o timer de inatividade em andamento; ao desligar, o
    // timer volta a contar para a sessão ociosa.
    const player = getGuild(guildId)?.getPlayer();

    if (player) {
      player.cancelIdleTimer();

      if (!enabled && !player.getCurrentSong()) {
        player.startIdleTimer();
      }
    }

    logger.info({ guildId, enabled }, TWENTY_FOUR_SEVEN_TOGGLED_INFO);

    return {
      ok: true,
      code: RESULT_CODES.TWENTY_FOUR_SEVEN_SET,
      enabled,
      message: enabled ? TWENTY_FOUR_SEVEN_ENABLED_RESPONSE : TWENTY_FOUR_SEVEN_DISABLED_RESPONSE,
    };
  });
}

export function announce(interaction) {
  return guard(async () => {
    const { guildId } = interaction;
    const enabled = interaction.options.getBoolean(ANNOUNCE_ENABLED_OPTION_NAME, true);

    await settingsStorage.update(guildId, { announceNowPlaying: enabled });
    applySessionSettings(guildId, { announceNowPlaying: enabled });
    logger.info({ guildId, enabled }, ANNOUNCE_TOGGLED_INFO);

    return {
      ok: true,
      code: RESULT_CODES.ANNOUNCE_SET,
      enabled,
      message: enabled ? ANNOUNCE_ENABLED_RESPONSE : ANNOUNCE_DISABLED_RESPONSE,
    };
  });
}

// Só canais de texto podem ser permitidos; a lista vazia libera todos os canais.
function requireTextChannel(channel) {
  if (!channel?.isTextBased?.()) {
    throw new SessionError(ERROR_CODES.INVALID_CHANNEL, INVALID_CHANNEL_ERROR);
  }

  return channel;
}

// `canal` omitido em `adicionar` usa o canal atual; aceita objeto ou id.
function resolveChannel(interaction, channelOrId) {
  if (typeof channelOrId === 'string') {
    return interaction.channels?.cache?.get?.(channelOrId) ?? null;
  }

  return channelOrId ?? interaction.channel ?? null;
}

function requireRestrictedChannels(settings) {
  if (settings.allowedTextChannelIds.length === 0) {
    throw new SessionError(ERROR_CODES.RESTRICTED_CHANNELS_EMPTY, RESTRICTED_CHANNELS_EMPTY_ERROR);
  }

  return settings;
}

function formatChannelLabel(channelId) {
  return formatTemplate(CHANNEL_MENTION_TEMPLATE, { channelId });
}

export function restrictChannelsAdd(interaction, channelOrId) {
  return guard(async () => {
    const { guildId } = interaction;
    const channel = requireTextChannel(resolveChannel(interaction, channelOrId));
    const current = await getGuildSettings(guildId);

    if (current.allowedTextChannelIds.includes(channel.id)) {
      throw new SessionError(
        ERROR_CODES.CHANNEL_ALREADY_RESTRICTED,
        CHANNEL_ALREADY_RESTRICTED_ERROR,
      );
    }

    await settingsStorage.update(guildId, {
      allowedTextChannelIds: [...current.allowedTextChannelIds, channel.id],
    });
    logger.info({ guildId, channelId: channel.id }, RESTRICTED_CHANNELS_UPDATED_INFO);

    return {
      ok: true,
      code: RESULT_CODES.RESTRICTED_CHANNEL_ADDED,
      channel: formatChannelLabel(channel.id),
    };
  });
}

export function restrictChannelsRemove(interaction, channelId) {
  return guard(async () => {
    const { guildId } = interaction;
    const current = requireRestrictedChannels(await getGuildSettings(guildId));

    if (!current.allowedTextChannelIds.includes(channelId)) {
      throw new SessionError(ERROR_CODES.CHANNEL_NOT_RESTRICTED, CHANNEL_NOT_RESTRICTED_ERROR);
    }

    await settingsStorage.update(guildId, {
      allowedTextChannelIds: current.allowedTextChannelIds.filter((id) => id !== channelId),
    });
    logger.info({ guildId, channelId }, RESTRICTED_CHANNELS_UPDATED_INFO);

    return {
      ok: true,
      code: RESULT_CODES.RESTRICTED_CHANNEL_REMOVED,
      channel: formatChannelLabel(channelId),
    };
  });
}

export function restrictChannelsList(interaction) {
  return guard(async () => {
    const { guildId } = interaction;
    // Lista vazia não é erro: não há restrições, todos os canais são permitidos.
    const { allowedTextChannelIds } = await getGuildSettings(guildId);

    return {
      ok: true,
      code: RESULT_CODES.RESTRICTED_CHANNELS,
      channels: allowedTextChannelIds.map(formatChannelLabel),
    };
  });
}

export function restrictChannelsClear(interaction) {
  return guard(async () => {
    const { guildId } = interaction;

    requireRestrictedChannels(await getGuildSettings(guildId));
    await settingsStorage.update(guildId, { allowedTextChannelIds: [] });
    logger.info({ guildId }, RESTRICTED_CHANNELS_UPDATED_INFO);

    return { ok: true, code: RESULT_CODES.RESTRICTED_CHANNELS_CLEARED };
  });
}

// Validação na entrada dos comandos de música e fila: sem restrição todos os
// canais valem; com restrição, o comando só roda nos canais permitidos.
export async function assertChannelAllowed(interaction) {
  const { guildId, channelId } = interaction;

  if (!guildId) {
    return true;
  }

  let allowed;

  try {
    ({ allowedTextChannelIds: allowed } = await settingsStorage.load(guildId));
  } catch (error) {
    logger.warn({ err: error, guildId }, RESTRICTED_CHANNELS_LOAD_FAILED_WARNING);

    return true;
  }

  if (allowed.length === 0 || allowed.includes(channelId)) {
    return true;
  }

  logger.warn({ guildId, channelId }, CHANNEL_NOT_ALLOWED_ERROR);

  throw new ValidationError(ERROR_CODES.CHANNEL_NOT_ALLOWED, CHANNEL_NOT_ALLOWED_ERROR);
}

// ---------------------------------------------------------------------------
// `/musicpanel`: a mensagem pública é o próprio painel; os botões chamam as
// operações da sessão e respondem trocando o embed com `interaction.update()`.

function getPanelPlayer(interaction) {
  const { guildId } = interaction;
  const player = getGuild(guildId)?.getPlayer();

  if (!player || player.getState() === PLAYER_STATES.DESTROYED) {
    throw new SessionError(ERROR_CODES.NO_ACTIVE_PLAYER, PANEL_NO_SESSION_RESPONSE);
  }

  validateVoiceState(interaction, getVoiceChannelId(guildId));

  return player;
}

function buildPanelSnapshot(interaction, player) {
  const current = player.getCurrentSong();

  return {
    song: current,
    positionMs: player.getPlaybackPositionMs(),
    volume: player.getVolume(),
    loopMode: player.getLoopMode(),
    filter: player.getFilter(),
    speed: player.getSpeed(),
    paused: player.getState() === PLAYER_STATES.PAUSED,
    upcomingCount: queueService.getUpcomingCount(interaction.guildId),
  };
}

// O painel pode ser aberto sem sessão: o embed vazio orienta a usar `/play` e
// os botões respondem que não há sessão ativa.
export function openMusicPanel(interaction) {
  return guard(() => {
    const player = getGuild(interaction.guildId)?.getPlayer();

    if (!player || player.getState() === PLAYER_STATES.DESTROYED) {
      return { ok: true, code: RESULT_CODES.PANEL_OPENED, snapshot: null };
    }

    validateVoiceState(interaction, getVoiceChannelId(interaction.guildId));

    return {
      ok: true,
      code: RESULT_CODES.PANEL_OPENED,
      snapshot: buildPanelSnapshot(interaction, player),
    };
  });
}

// O painel guarda a sessão, o canal e quem o abriu: os avisos de faixa trocam o
// embed dele e os botões só aceitam o dono.
export function registerPanel(interaction, message) {
  const session = getGuild(interaction.guildId)?.getSession();

  if (!session || !message || !interaction.channelId) {
    return false;
  }

  Object.assign(session, {
    panel: message,
    panelChannelId: interaction.channelId,
    panelOwnerId: interaction.user.id,
  });

  return true;
}

function requirePanelSong(player) {
  if (!player.getCurrentSong()) {
    throw new SessionError(ERROR_CODES.NO_CURRENT_SONG, PANEL_EMPTY_DESCRIPTION);
  }

  return player;
}

function togglePanelPause(player) {
  if (player.getState() === PLAYER_STATES.PAUSED) {
    player.resume();
    return;
  }

  player.pause();
}

// Cada botão reutiliza a operação correspondente da sessão; o `stop` encerra a
// sessão e o embed do painel volta ao estado vazio.
const PANEL_HANDLERS = Object.freeze({
  [PANEL_ACTION_PAUSE_RESUME]: (interaction, player) => {
    requirePanelSong(player);
    togglePanelPause(player);
  },
  [PANEL_ACTION_SKIP]: (_interaction, player) => {
    requirePanelSong(player).skip();
  },
  [PANEL_ACTION_STOP]: (interaction) => {
    const player = getPanelPlayer(interaction);

    requirePanelSong(player).stopUserInitiated();
    disconnect(interaction.guildId);
  },
  [PANEL_ACTION_LOOP]: (_interaction, player) => {
    const next = player.getLoopMode() === LOOP_MODES.QUEUE ? LOOP_MODES.OFF : LOOP_MODES.QUEUE;

    player.setLoopMode(next);
  },
  [PANEL_ACTION_SHUFFLE]: (interaction) => {
    queueService.shuffleUpcoming(interaction.guildId);
  },
});

export function panelAction(interaction, action) {
  return guard(() => {
    const handler = PANEL_HANDLERS[action];

    if (!handler) {
      throw new SessionError(ERROR_CODES.INVALID_PLAYER_STATE, INVALID_STATE_RESPONSE);
    }

    if (action === PANEL_ACTION_STOP) {
      handler(interaction);

      return { ok: true, code: RESULT_CODES.PANEL_UPDATED, snapshot: null };
    }

    const player = getPanelPlayer(interaction);

    handler(interaction, player);

    return {
      ok: true,
      code: RESULT_CODES.PANEL_UPDATED,
      snapshot: buildPanelSnapshot(interaction, player),
    };
  });
}

// O evento de interação atualiza a mensagem do painel com o estado retornado
// pela ação; `interaction.update()` mantém o painel público no mesmo lugar.
export async function updatePanel(interaction, result) {
  try {
    await interaction.update(buildMusicPanelPayload(result.snapshot, interaction.guildId));
  } catch (error) {
    logger.error({ err: error, guildId: interaction.guildId }, PANEL_SEND_FAILED_WARNING);
  }
}

export function getPanelSession(guildId) {
  return getGuild(guildId)?.getSession() ?? null;
}

export function isPanelOwner(guildId, userId) {
  const { panelOwnerId } = getPanelSession(guildId) ?? {};

  return Boolean(panelOwnerId) && panelOwnerId === userId;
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
  // O `/sleeptimer` da guild não sobrevive à sessão que ele encerraria.
  clearSleepTimer(guildId);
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
