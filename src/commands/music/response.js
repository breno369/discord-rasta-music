import { randomUUID } from 'node:crypto';

import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
} from 'discord.js';

import {
  ALREADY_CONNECTED_RESPONSE,
  AUDIO_FILTER_LABELS,
  COMMAND_FAILURE_RESPONSE,
  CONFIRM_ACTION_ID_SEPARATOR,
  CONFIRM_ADD_ACTION,
  CONFIRM_ADD_LABEL,
  CONFIRM_EMBED_TITLE,
  CONFIRM_PROMPT_RESPONSE,
  CONFIRM_SELECTED_MARKER,
  CONFIRM_TRACK_INFO_TEMPLATE,
  CONFIRM_VIDEO_ITEM_TEMPLATE,
  CONFIRM_VIDEO_LIST_HEADER,
  FAILURE_DETAIL_TEMPLATE,
  FILTER_APPLIED_TEMPLATE,
  FILTER_SPEED_TEMPLATE,
  GRABBED_TEMPLATE,
  GRAB_EMBED_TITLE,
  GRAB_FOOTER_TEMPLATE,
  HISTORY_CLEARED_RESPONSE,
  HISTORY_EMBED_TITLE,
  HISTORY_EMPTY_RESPONSE,
  HISTORY_FOOTER_TEMPLATE,
  JOINED_TEMPLATE,
  LEFT_RESPONSE,
  LOOP_MODE_LABELS,
  LOOP_SET_TEMPLATE,
  NO_DUPLICATES_REMOVED_RESPONSE,
  NOW_PLAYING_EMBED_TITLE,
  NOW_PLAYING_FILTER_FIELD_NAME,
  NOW_PLAYING_LOOP_FIELD_NAME,
  NOW_PLAYING_PAUSED_LABEL,
  NOW_PLAYING_PLAYING_LABEL,
  NOW_PLAYING_PROGRESS_TEMPLATE,
  NOW_PLAYING_STATE_FIELD_NAME,
  NOW_PLAYING_VOLUME_FIELD_NAME,
  PANEL_BUTTON_LABELS,
  PANEL_BUTTON_PAUSE_LABEL,
  PANEL_BUTTON_RESUME_LABEL,
  PANEL_EMBED_TITLE,
  PANEL_EMPTY_DESCRIPTION,
  PANEL_FOOTER_TEXT,
  PAUSED_RESPONSE,
  PLAY_EMBED_TITLE,
  PLAY_PLAYLIST_ADDED_TEMPLATE,
  PLAYBACK_FAILED_RESPONSE,
  PLAYLIST_CREATED_TEMPLATE,
  PLAYLIST_DELETED_TEMPLATE,
  PLAYLIST_DETAILS_EMBED_TITLE,
  PLAYLIST_EMPTY_RESPONSE,
  PLAYLIST_FALLBACK_NAME,
  PLAYLIST_LIST_EMBED_TITLE,
  PLAYLIST_LOADED_TEMPLATE,
  PLAYLIST_RENAMED_TEMPLATE,
  PLAYLIST_SAVED_ADDED_FIELD_NAME,
  PLAYLIST_SAVED_EMBED_TITLE,
  PLAYLIST_SAVED_OVERWRITTEN_FIELD_NAME,
  PLAYLIST_SAVED_TEMPLATE,
  PLAYLIST_SONG_ADDED_TEMPLATE,
  PLAYLIST_SONG_REMOVED_TEMPLATE,
  PLAYLIST_SONGS_EMPTY_RESPONSE,
  QUEUE_CLEARED_TEMPLATE,
  QUEUE_CURRENT_TEMPLATE,
  QUEUE_DUPLICATES_REMOVED_TEMPLATE,
  QUEUE_EMBED_TITLE,
  QUEUE_EMPTY_FIELD_NAME,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_FOOTER_TEMPLATE,
  QUEUE_ITEM_TEMPLATE,
  QUEUE_MOVED_TEMPLATE,
  QUEUE_PREVIOUS_TEMPLATE,
  QUEUE_REMOVED_TEMPLATE,
  QUEUE_SHUFFLED_TEMPLATE,
  QUEUE_SKIPPED_TO_TEMPLATE,
  QUEUE_UPCOMING_HEADER,
  RESUMED_RESPONSE,
  RESTRICTED_CHANNELS_EMBED_TITLE,
  RESTRICTED_CHANNELS_FOOTER_TEMPLATE,
  RESTRICTED_CHANNELS_ITEM_TEMPLATE,
  RESTRICTED_CHANNELS_LIST_EMPTY_RESPONSE,
  RESTRICTED_CHANNELS_CLEARED_RESPONSE,
  RESTRICTED_CHANNEL_ADDED_TEMPLATE,
  RESTRICTED_CHANNEL_REMOVED_TEMPLATE,
  SEEK_DONE_TEMPLATE,
  SEEK_FORWARD_TEMPLATE,
  SEEK_REWIND_TEMPLATE,
  STATS_EMBED_FOOTER,
  STATS_EMBED_TITLE,
  STATS_GUILDS_FIELD_NAME,
  STATS_MEMORY_FIELD_NAME,
  STATS_MEMORY_VALUE_TEMPLATE,
  STATS_PLAYERS_FIELD_NAME,
  STATS_UPTIME_FIELD_NAME,
  STATS_UPTIME_TEMPLATE,
  STATS_VERSION_ENGINES,
  STATS_VERSION_ITEM_TEMPLATE,
  STATS_VERSIONS_FIELD_NAME,
  SEARCH_EMBED_FOOTER_TEMPLATE,
  SEARCH_EMBED_TITLE,
  SEARCH_OPTION_DESCRIPTION_TEMPLATE,
  SEARCH_OPTION_LABEL_TEMPLATE,
  SEARCH_RESULT_ITEM_TEMPLATE,
  SEARCH_SELECT_PLACEHOLDER,
  SETTINGS_EMBED_TITLE,
  SETTINGS_UPDATED_TEMPLATE,
  SETTINGS_VIEW_TEMPLATE,
  SKIPPED_RESPONSE,
  SLEEP_TIMER_CANCELLED_RESPONSE,
  SLEEP_TIMER_SET_TEMPLATE,
  SONG_AUTHOR_FIELD_NAME,
  SONG_DURATION_FIELD_NAME,
  SONG_SOURCE_FIELD_NAME,
  SOURCE_LABELS,
  STOPPED_RESPONSE,
  TRACK_INSERTED_TEMPLATE,
  TRACK_REPLAYED_TEMPLATE,
  UNKNOWN_AUTHOR_LABEL,
  UNKNOWN_DURATION_LABEL,
  UNKNOWN_TITLE_LABEL,
  VOLUME_SET_TEMPLATE,
} from '../../constants/commands.js';
import {
  CHOICE_BUTTON_ID_PREFIX,
  DEFAULT_PLAYBACK_SPEED,
  EMBED_ACCENT_COLOR,
  EMBED_DESCRIPTION_MAX_LENGTH,
  EMBED_FIELD_VALUE_MAX_LENGTH,
  EMBED_TITLE_MAX_LENGTH,
  FAILURE_DETAIL_MAX_LENGTH,
  LOOP_MODES,
  PANEL_ACTION_LOOP,
  PANEL_ACTION_PAUSE_RESUME,
  PANEL_ACTION_STOP,
  PANEL_ACTIONS,
  PANEL_BUTTON_ID_PREFIX,
  PANEL_ID_SEPARATOR,
  QUEUE_TITLE_MAX_LENGTH,
  RESULT_CODES,
  SEARCH_MENU_ID_PREFIX,
  SELECT_OPTION_DESCRIPTION_MAX_LENGTH,
  SELECT_OPTION_LABEL_MAX_LENGTH,
  SELECT_OPTION_VALUE_MAX_LENGTH,
} from '../../constants/settings.js';
import { formatTemplate, formatText, truncateText } from '../../utils/format.js';
import { buildProgressBar, formatDuration, formatSeekTime } from '../../utils/time.js';

const URL_PATTERN = /^https?:\/\//;
const FAILURE_PAYLOAD = Object.freeze({
  content: COMMAND_FAILURE_RESPONSE,
  flags: MessageFlags.Ephemeral,
});

function isHttpUrl(value) {
  return URL_PATTERN.test(value ?? '');
}

function normalizeContent(content) {
  return typeof content === 'string' && content.trim() !== '' ? content : COMMAND_FAILURE_RESPONSE;
}

function hasPayload(payload) {
  return Boolean(
    (payload.content && payload.content.trim() !== '') ||
    (payload.embeds && payload.embeds.length > 0),
  );
}

function buildQueueEmbed(queue) {
  const sections = [];

  if (queue.current) {
    sections.push(
      formatTemplate(QUEUE_CURRENT_TEMPLATE, { title: truncateText(queue.current.title) }),
    );
  }

  const upcoming = Array.isArray(queue.upcoming) ? queue.upcoming : [];

  if (upcoming.length > 0) {
    sections.push(QUEUE_UPCOMING_HEADER);
    upcoming.forEach((song, index) => {
      sections.push(
        formatTemplate(QUEUE_ITEM_TEMPLATE, {
          index: index + 1,
          title: truncateText(song.title),
        }),
      );
    });
  }

  const description = sections.join('') || QUEUE_EMPTY_RESPONSE;

  return new EmbedBuilder()
    .setTitle(QUEUE_EMBED_TITLE)
    .setDescription(description)
    .setFooter({
      text: formatTemplate(QUEUE_FOOTER_TEMPLATE, { count: queue.size }),
    });
}

function getSourceLabel(source) {
  return SOURCE_LABELS[source] ?? source;
}

// Arquivos locais usam caminhos no disco, que o Discord não aceita como URL.
function getPreviewUrl(value) {
  return isHttpUrl(value) ? value : null;
}

function formatAuthor(author) {
  return formatText(author, EMBED_FIELD_VALUE_MAX_LENGTH, UNKNOWN_AUTHOR_LABEL);
}

function formatTitle(title) {
  return formatText(title, EMBED_TITLE_MAX_LENGTH, UNKNOWN_TITLE_LABEL);
}

function formatDurationLabel(duration) {
  return duration > 0 ? formatDuration(duration) : UNKNOWN_DURATION_LABEL;
}

function getOptionLabel(song, index) {
  const label = formatTemplate(SEARCH_OPTION_LABEL_TEMPLATE, {
    index: index + 1,
    title: formatTitle(song.title),
  });

  return formatText(label, SELECT_OPTION_LABEL_MAX_LENGTH, UNKNOWN_TITLE_LABEL);
}

function getOptionDescription(song) {
  const description = formatTemplate(SEARCH_OPTION_DESCRIPTION_TEMPLATE, {
    author: formatAuthor(song.author),
    duration: formatDurationLabel(song.duration),
  });

  return formatText(description, SELECT_OPTION_DESCRIPTION_MAX_LENGTH, UNKNOWN_TITLE_LABEL);
}

function buildSearchMenu(results, customId) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(SEARCH_SELECT_PLACEHOLDER);

  results.forEach((result, index) => {
    menu.addOptions({
      label: getOptionLabel(result.song, index),
      description: getOptionDescription(result.song),
      value: formatText(
        result.value ?? result.song.id,
        SELECT_OPTION_VALUE_MAX_LENGTH,
        String(index),
      ),
    });
  });

  return new ActionRowBuilder().addComponents(menu);
}

function addSyncedVideo(menu, result, selectedId) {
  menu.addOptions({
    label: getOptionLabel(result.video, menu.options.length),
    description: getOptionDescription(result.video),
    value: formatText(result.value, SELECT_OPTION_VALUE_MAX_LENGTH, result.value),
    default: result.video.id === selectedId,
  });
}

// O menu da confirmação mostra os vídeos já sincronizados; escolher um deles
// adiciona a corrida da busca com aquele vídeo preferido.
function buildSyncPicker({ results, customId, preferredVideoId }) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(SEARCH_SELECT_PLACEHOLDER);

  results.forEach((result) => addSyncedVideo(menu, result, preferredVideoId));

  return new ActionRowBuilder().addComponents(menu);
}

function buildSongEmbed(song, title = PLAY_EMBED_TITLE) {
  const thumbnail = getPreviewUrl(song.thumbnail);
  const pageUrl = getPreviewUrl(song.url);
  const embed = new EmbedBuilder()
    .setAuthor({ name: title })
    .setTitle(formatTitle(song.title))
    .setColor(EMBED_ACCENT_COLOR)
    .addFields(
      { name: SONG_AUTHOR_FIELD_NAME, value: formatAuthor(song.author), inline: true },
      {
        name: SONG_DURATION_FIELD_NAME,
        value: formatDurationLabel(song.duration),
        inline: true,
      },
      { name: SONG_SOURCE_FIELD_NAME, value: getSourceLabel(song.source), inline: true },
    );

  if (pageUrl) {
    embed.setURL(pageUrl);
  }

  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  return embed;
}

// Embed discreto enviado no canal da sessão pela música que começa a tocar.
export function buildNowPlayingEmbed(song) {
  return buildSongEmbed(song, NOW_PLAYING_EMBED_TITLE);
}

// `/nowplaying` mostra o mesmo embed da faixa atual com a barra de progresso e
// o estado da sessão; sem duração a barra mostra a faixa vazia.
function formatProgress({ positionMs, duration }) {
  const elapsed = formatDuration(((positionMs ?? 0) / 1000) | 0);

  return formatTemplate(NOW_PLAYING_PROGRESS_TEMPLATE, {
    bar: buildProgressBar(positionMs ?? 0, duration ?? 0),
    elapsed,
    duration: formatDurationLabel(duration),
  });
}

export function buildNowPlayingDetailsEmbed(result) {
  const embed = buildSongEmbed(result.song, NOW_PLAYING_EMBED_TITLE)
    .setDescription(formatProgress(result))
    .addFields(
      {
        name: NOW_PLAYING_VOLUME_FIELD_NAME,
        value: `${result.volume ?? 0}%`,
        inline: true,
      },
      {
        name: NOW_PLAYING_LOOP_FIELD_NAME,
        value: LOOP_MODE_LABELS[result.loopMode] ?? result.loopMode,
        inline: true,
      },
      {
        name: NOW_PLAYING_FILTER_FIELD_NAME,
        value: formatFilterLabel(result.filter, result.speed),
        inline: true,
      },
      {
        name: NOW_PLAYING_STATE_FIELD_NAME,
        value: result.paused ? NOW_PLAYING_PAUSED_LABEL : NOW_PLAYING_PLAYING_LABEL,
        inline: true,
      },
    );

  return embed;
}

// `/grab`: o embed vai por direct message, então o rodapé aponta quem pediu e a
// descrição leva o link direto para abrir a faixa.
export function buildGrabEmbed(song, user) {
  const pageUrl = getPreviewUrl(song.url);
  const embed = buildSongEmbed(song, GRAB_EMBED_TITLE).setFooter({
    text: formatTemplate(GRAB_FOOTER_TEMPLATE, {
      user: formatText(user?.username, EMBED_FIELD_VALUE_MAX_LENGTH, UNKNOWN_AUTHOR_LABEL),
    }),
  });

  return pageUrl ? embed.setDescription(pageUrl) : embed;
}

function formatFilterLabel(filter, speed) {
  // "Velocidade" não descreve um efeito próprio: o rótulo mostra o multiplicador.
  const label = AUDIO_FILTER_LABELS[filter] ?? filter;

  if (Number.isFinite(speed) && speed !== DEFAULT_PLAYBACK_SPEED) {
    return formatTemplate(FILTER_SPEED_TEMPLATE, { filter: label, speed });
  }

  return label;
}

// `/forward` e `/rewind` levam a quantidade deslocada; `/seek` responde com o
// tempo final alcançado.
function buildSeekContent(result) {
  if (Number.isFinite(result.amount)) {
    return result.amount > 0
      ? formatTemplate(SEEK_FORWARD_TEMPLATE, { seconds: result.amount })
      : formatTemplate(SEEK_REWIND_TEMPLATE, { seconds: Math.abs(result.amount) });
  }

  return formatTemplate(SEEK_DONE_TEMPLATE, {
    time: formatSeekTime(Math.max(0, result.seconds ?? 0)),
  });
}

// Cada resultado traz a Song da faixa (metadados oficiais) e o vídeo usado na
// reprodução; o menu mostra a faixa e o player usa o vídeo.
function formatSearchItem(result, index) {
  const { song } = result;

  return formatTemplate(SEARCH_RESULT_ITEM_TEMPLATE, {
    index: index + 1,
    title: formatTitle(song.title),
    author: formatAuthor(song.author),
    duration: formatDurationLabel(song.duration),
  });
}

function buildSearchEmbed(results, source) {
  const description = results.map(formatSearchItem).join('');

  return new EmbedBuilder()
    .setTitle(SEARCH_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(truncateText(description.trim(), EMBED_DESCRIPTION_MAX_LENGTH))
    .setFooter({
      text: formatTemplate(SEARCH_EMBED_FOOTER_TEMPLATE, { source: getSourceLabel(source) }),
    });
}

export function buildSearchPayload(result) {
  const customId = result.customId ?? `${SEARCH_MENU_ID_PREFIX}${randomUUID()}`;
  const payload = {
    embeds: [buildSearchEmbed(result.results, result.source)],
    components: [buildSearchMenu(result.results, customId)],
  };

  return { customId, payload };
}

function buildConfirmEmbed({ results, preferredVideoId }) {
  const videos = results.map((result) => result.video);
  const selectedId = preferredVideoId ?? videos[0]?.id;
  const list = formatTemplate(CONFIRM_VIDEO_LIST_HEADER, { count: videos.length });
  const items = videos.map((video, index) =>
    formatTemplate(CONFIRM_VIDEO_ITEM_TEMPLATE, {
      index: index + 1,
      marker: video.id === selectedId ? CONFIRM_SELECTED_MARKER : '',
      author: formatAuthor(video.author),
      title: truncateText(video.title, QUEUE_TITLE_MAX_LENGTH),
    }),
  );
  const track = results[0].song;
  const trackInfo = formatTemplate(CONFIRM_TRACK_INFO_TEMPLATE, {
    title: formatTitle(track.title),
    author: formatAuthor(track.author),
    duration: formatDurationLabel(track.duration),
  });
  const thumbnail = getPreviewUrl(track.thumbnail || videos[0]?.thumbnail);
  const embed = new EmbedBuilder()
    .setAuthor({ name: CONFIRM_EMBED_TITLE })
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(
      truncateText([trackInfo, list, ...items].join(''), EMBED_DESCRIPTION_MAX_LENGTH),
    )
    .setFooter({ text: CONFIRM_PROMPT_RESPONSE });

  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  return embed;
}

// O vídeo marcado é o que entra na fila: "Adicionar" confirma a escolha atual e
// o menu permite trocar por outro vídeo antes de confirmar.
function buildConfirmRow(customId) {
  const add = new ButtonBuilder()
    .setCustomId(
      `${CHOICE_BUTTON_ID_PREFIX}${customId}${CONFIRM_ACTION_ID_SEPARATOR}${CONFIRM_ADD_ACTION}`,
    )
    .setLabel(CONFIRM_ADD_LABEL)
    .setStyle(ButtonStyle.Success);

  return new ActionRowBuilder().addComponents(add);
}

export function buildConfirmPayload(confirmation) {
  const customId = confirmation.customId ?? `${SEARCH_MENU_ID_PREFIX}${randomUUID()}`;

  return {
    customId,
    payload: {
      embeds: [buildConfirmEmbed(confirmation)],
      components: [buildSyncPicker({ ...confirmation, customId }), buildConfirmRow(customId)],
    },
  };
}

export function buildSyncPickerPayload(confirmation) {
  return {
    customId: confirmation.customId,
    payload: {
      embeds: [buildConfirmEmbed(confirmation)],
      components: [buildSyncPicker(confirmation)],
    },
  };
}

function buildFailureContent(result) {
  const message = normalizeContent(result.message);

  if (!result.detail) {
    return message;
  }

  return formatTemplate(FAILURE_DETAIL_TEMPLATE, {
    message,
    detail: truncateText(result.detail, FAILURE_DETAIL_MAX_LENGTH),
  });
}

const STATIC_MESSAGES = Object.freeze({
  [RESULT_CODES.PAUSED]: PAUSED_RESPONSE,
  [RESULT_CODES.RESUMED]: RESUMED_RESPONSE,
  [RESULT_CODES.SKIPPED]: SKIPPED_RESPONSE,
  [RESULT_CODES.STOPPED]: STOPPED_RESPONSE,
  [RESULT_CODES.LEFT]: LEFT_RESPONSE,
  [RESULT_CODES.ALREADY_CONNECTED]: ALREADY_CONNECTED_RESPONSE,
  [RESULT_CODES.HISTORY_CLEARED]: HISTORY_CLEARED_RESPONSE,
});

function buildHistoryEmbed(items) {
  const list = Array.isArray(items) ? items : [];
  const description =
    list.length > 0
      ? list
          .map((song, index) =>
            formatTemplate(QUEUE_ITEM_TEMPLATE, {
              index: index + 1,
              title: truncateText(song.title),
            }),
          )
          .join('')
      : HISTORY_EMPTY_RESPONSE;

  return new EmbedBuilder()
    .setTitle(HISTORY_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(truncateText(description, EMBED_DESCRIPTION_MAX_LENGTH))
    .setFooter({ text: formatTemplate(HISTORY_FOOTER_TEMPLATE, { count: list.length }) });
}

function buildPlaylistListEmbed(playlists) {
  const list = Array.isArray(playlists) ? playlists : [];
  const description =
    list.length > 0
      ? list
          .map((playlist, index) =>
            formatTemplate(QUEUE_ITEM_TEMPLATE, {
              index: index + 1,
              title: `${truncateText(playlist.name)} (${playlist.songs?.length ?? 0})`,
            }),
          )
          .join('')
      : PLAYLIST_EMPTY_RESPONSE;

  return new EmbedBuilder()
    .setTitle(PLAYLIST_LIST_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(truncateText(description, EMBED_DESCRIPTION_MAX_LENGTH));
}

function buildPlaylistDetailsEmbed(playlist) {
  const songs = Array.isArray(playlist?.songs) ? playlist.songs : [];
  const description =
    songs.length > 0
      ? songs
          .map((song, index) =>
            formatTemplate(QUEUE_ITEM_TEMPLATE, {
              index: index + 1,
              title: truncateText(song.title),
            }),
          )
          .join('')
      : PLAYLIST_SONGS_EMPTY_RESPONSE;

  return new EmbedBuilder()
    .setTitle(
      formatTemplate(PLAYLIST_DETAILS_EMBED_TITLE, { name: truncateText(playlist?.name ?? '') }),
    )
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(truncateText(description, EMBED_DESCRIPTION_MAX_LENGTH));
}

// A Fila salva mostra o total resultante e quantas faixas entraram nesta
// operação, deixando claro quando a playlist existente foi anexada ou trocada.
function buildPlaylistSavedEmbed(result) {
  const total = Array.isArray(result.playlist?.songs) ? result.playlist.songs.length : 0;
  const fieldName = result.overwritten
    ? PLAYLIST_SAVED_OVERWRITTEN_FIELD_NAME
    : PLAYLIST_SAVED_ADDED_FIELD_NAME;

  return new EmbedBuilder()
    .setTitle(PLAYLIST_SAVED_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(
      formatTemplate(PLAYLIST_SAVED_TEMPLATE, {
        name: truncateText(result.playlist?.name ?? ''),
        count: total,
      }),
    )
    .addFields({
      name: fieldName,
      value: formatText(String(result.count ?? 0), EMBED_FIELD_VALUE_MAX_LENGTH, '0'),
    });
}

function formatUptime(uptimeMs) {
  const totalSeconds = Math.max(0, Math.floor((uptimeMs ?? 0) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return formatTemplate(STATS_UPTIME_TEMPLATE, { days, hours, minutes, seconds });
}

function formatVersions(versions) {
  return Object.entries(STATS_VERSION_ENGINES)
    .map(([key, name]) =>
      formatTemplate(STATS_VERSION_ITEM_TEMPLATE, { name, version: versions?.[key] ?? '' }),
    )
    .join('\n');
}

export function buildStatsEmbed(stats) {
  return new EmbedBuilder()
    .setTitle(STATS_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .addFields(
      {
        name: STATS_UPTIME_FIELD_NAME,
        value: formatUptime(stats?.uptimeMs),
        inline: true,
      },
      {
        name: STATS_GUILDS_FIELD_NAME,
        value: String(stats?.guilds ?? 0),
        inline: true,
      },
      {
        name: STATS_PLAYERS_FIELD_NAME,
        value: String(stats?.activePlayers ?? 0),
        inline: true,
      },
      {
        name: STATS_MEMORY_FIELD_NAME,
        value: formatTemplate(STATS_MEMORY_VALUE_TEMPLATE, {
          rss: stats?.memory?.rssMb ?? 0,
          heap: stats?.memory?.heapMb ?? 0,
        }),
        inline: true,
      },
      {
        name: STATS_VERSIONS_FIELD_NAME,
        value: formatVersions(stats?.versions),
      },
    )
    .setFooter({ text: STATS_EMBED_FOOTER });
}

function buildSettingsEmbed(settings) {
  const idleSeconds = Math.round((settings?.idleTimeoutMs ?? 0) / 1000);
  return new EmbedBuilder()
    .setTitle(SETTINGS_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(
      formatTemplate(SETTINGS_VIEW_TEMPLATE, {
        volume: settings?.defaultVolume ?? 0,
        idleSeconds,
      }),
    );
}

// Texto do painel: a descrição traz a música e o progresso, e os campos mostram o
// estado da sessão; sem música o painel só orienta a abrir uma sessão.
function buildPanelDescription(snapshot) {
  if (!snapshot?.song) {
    return PANEL_EMPTY_DESCRIPTION;
  }

  return [
    formatTitle(snapshot.song.title),
    formatAuthor(snapshot.song.author),
    formatProgress(snapshot),
  ].join('\n');
}

function buildPanelFields(snapshot) {
  if (!snapshot?.song) {
    return [];
  }

  return [
    {
      name: NOW_PLAYING_STATE_FIELD_NAME,
      value: snapshot.paused ? NOW_PLAYING_PAUSED_LABEL : NOW_PLAYING_PLAYING_LABEL,
      inline: true,
    },
    { name: NOW_PLAYING_VOLUME_FIELD_NAME, value: `${snapshot.volume ?? 0}%`, inline: true },
    {
      name: NOW_PLAYING_LOOP_FIELD_NAME,
      value: LOOP_MODE_LABELS[snapshot.loopMode] ?? snapshot.loopMode,
      inline: true,
    },
    {
      name: NOW_PLAYING_FILTER_FIELD_NAME,
      value: formatFilterLabel(snapshot.filter, snapshot.speed),
      inline: true,
    },
    { name: QUEUE_EMPTY_FIELD_NAME, value: String(snapshot.upcomingCount ?? 0), inline: true },
  ];
}

function buildPanelButtonLabel(action, snapshot) {
  if (action === PANEL_ACTION_PAUSE_RESUME) {
    return snapshot?.paused ? PANEL_BUTTON_RESUME_LABEL : PANEL_BUTTON_PAUSE_LABEL;
  }

  return PANEL_BUTTON_LABELS[action];
}

function buildPanelButtons(guildId, snapshot) {
  const active = Boolean(snapshot?.song);

  return new ActionRowBuilder().addComponents(
    ...PANEL_ACTIONS.map((action) =>
      new ButtonBuilder()
        .setCustomId(`${PANEL_BUTTON_ID_PREFIX}${guildId}${PANEL_ID_SEPARATOR}${action}`)
        .setLabel(buildPanelButtonLabel(action, snapshot))
        .setStyle(buildPanelButtonStyle(action, snapshot))
        .setDisabled(!active),
    ),
  );
}

function buildPanelButtonStyle(action, snapshot) {
  if (action === PANEL_ACTION_PAUSE_RESUME) {
    return ButtonStyle.Primary;
  }

  if (action === PANEL_ACTION_STOP) {
    return ButtonStyle.Danger;
  }

  if (action === PANEL_ACTION_LOOP && snapshot?.loopMode === LOOP_MODES.QUEUE) {
    return ButtonStyle.Success;
  }

  return ButtonStyle.Secondary;
}

// `/musicpanel`: o embed e os botões do painel, também usados para atualizar a
// mensagem depois de cada clique.
export function buildMusicPanelPayload(snapshot, guildId) {
  const thumbnail = getPreviewUrl(snapshot?.song?.thumbnail);
  const embed = new EmbedBuilder()
    .setTitle(PANEL_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(truncateText(buildPanelDescription(snapshot), EMBED_DESCRIPTION_MAX_LENGTH))
    .addFields(buildPanelFields(snapshot))
    .setFooter({ text: PANEL_FOOTER_TEXT });

  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  return { embeds: [embed], components: [buildPanelButtons(guildId, snapshot)] };
}

function buildRestrictedChannelsEmbed(channels) {
  const description = channels
    .map((channel, index) =>
      formatTemplate(RESTRICTED_CHANNELS_ITEM_TEMPLATE, { index: index + 1, channel }),
    )
    .join('');

  return new EmbedBuilder()
    .setTitle(RESTRICTED_CHANNELS_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(
      truncateText(
        description || RESTRICTED_CHANNELS_LIST_EMPTY_RESPONSE,
        EMBED_DESCRIPTION_MAX_LENGTH,
      ),
    )
    .setFooter({
      text: formatTemplate(RESTRICTED_CHANNELS_FOOTER_TEMPLATE, { count: channels.length }),
    });
}

function buildDynamicContent(result) {
  switch (result.code) {
    case RESULT_CODES.PLAY_PLAYLIST_ADDED:
      return formatTemplate(PLAY_PLAYLIST_ADDED_TEMPLATE, {
        name: truncateText(result.playlistName || PLAYLIST_FALLBACK_NAME),
        count: result.count ?? 0,
      });
    case RESULT_CODES.QUEUE_REMOVED:
      return result.song?.title
        ? formatTemplate(QUEUE_REMOVED_TEMPLATE, { title: truncateText(result.song.title) })
        : null;
    case RESULT_CODES.QUEUE_CLEARED:
      return formatTemplate(QUEUE_CLEARED_TEMPLATE, { count: result.count ?? 0 });
    case RESULT_CODES.QUEUE_SHUFFLED:
      return formatTemplate(QUEUE_SHUFFLED_TEMPLATE, { count: result.count ?? 0 });
    case RESULT_CODES.QUEUE_MOVED:
      return result.song?.title
        ? formatTemplate(QUEUE_MOVED_TEMPLATE, {
            title: truncateText(result.song.title),
            from: result.from,
            to: result.to,
          })
        : null;
    case RESULT_CODES.QUEUE_PREVIOUS:
      return result.song?.title
        ? formatTemplate(QUEUE_PREVIOUS_TEMPLATE, { title: truncateText(result.song.title) })
        : null;
    case RESULT_CODES.QUEUE_SKIPPED_TO:
      return result.song?.title
        ? formatTemplate(QUEUE_SKIPPED_TO_TEMPLATE, {
            title: truncateText(result.song.title),
            count: result.skipped ?? 0,
          })
        : null;
    case RESULT_CODES.QUEUE_DUPLICATES_REMOVED:
      return result.count > 0
        ? formatTemplate(QUEUE_DUPLICATES_REMOVED_TEMPLATE, { count: result.count })
        : NO_DUPLICATES_REMOVED_RESPONSE;
    case RESULT_CODES.TRACK_REPLAYED:
      return result.song?.title
        ? formatTemplate(TRACK_REPLAYED_TEMPLATE, { title: truncateText(result.song.title) })
        : null;
    case RESULT_CODES.TRACK_INSERTED:
      return result.song?.title
        ? formatTemplate(TRACK_INSERTED_TEMPLATE, { title: truncateText(result.song.title) })
        : null;
    case RESULT_CODES.TRACK_GRABBED:
      return GRABBED_TEMPLATE;
    case RESULT_CODES.SEEKED:
      return buildSeekContent(result);
    case RESULT_CODES.FILTER_APPLIED:
      return formatTemplate(FILTER_APPLIED_TEMPLATE, {
        filter: formatFilterLabel(result.filter, result.speed),
      });
    case RESULT_CODES.LOOP_SET:
      return formatTemplate(LOOP_SET_TEMPLATE, {
        mode: LOOP_MODE_LABELS[result.mode] ?? result.mode,
      });
    case RESULT_CODES.VOLUME_SET:
      return formatTemplate(VOLUME_SET_TEMPLATE, { volume: result.volume ?? 0 });
    case RESULT_CODES.JOINED:
      return formatTemplate(JOINED_TEMPLATE, { channel: result.channel });
    case RESULT_CODES.PLAYLIST_CREATED:
      return formatTemplate(PLAYLIST_CREATED_TEMPLATE, {
        name: truncateText(result.playlist?.name),
      });
    case RESULT_CODES.PLAYLIST_DELETED:
      return formatTemplate(PLAYLIST_DELETED_TEMPLATE, {
        name: truncateText(result.playlist?.name),
      });
    case RESULT_CODES.PLAYLIST_RENAMED:
      return formatTemplate(PLAYLIST_RENAMED_TEMPLATE, {
        oldName: truncateText(result.oldName ?? result.playlist?.name),
        newName: truncateText(result.playlist?.name),
      });
    case RESULT_CODES.PLAYLIST_SONG_ADDED:
      return formatTemplate(PLAYLIST_SONG_ADDED_TEMPLATE, {
        title: truncateText(result.song?.title),
        name: truncateText(result.playlist?.name),
      });
    case RESULT_CODES.PLAYLIST_SONG_REMOVED:
      return formatTemplate(PLAYLIST_SONG_REMOVED_TEMPLATE, {
        title: truncateText(result.song?.title),
        name: truncateText(result.playlist?.name),
      });
    case RESULT_CODES.PLAYLIST_LOADED:
      return formatTemplate(PLAYLIST_LOADED_TEMPLATE, {
        name: truncateText(result.playlistName || PLAYLIST_FALLBACK_NAME),
        count: result.count ?? 0,
      });
    case RESULT_CODES.SETTINGS_UPDATED:
      return formatTemplate(SETTINGS_UPDATED_TEMPLATE, {
        volume: result.settings?.defaultVolume ?? 0,
        idleSeconds: Math.round((result.settings?.idleTimeoutMs ?? 0) / 1000),
      });
    case RESULT_CODES.AUTOPLAY_TOGGLED:
    case RESULT_CODES.TWENTY_FOUR_SEVEN_SET:
    case RESULT_CODES.ANNOUNCE_SET:
      return result.message ?? null;
    case RESULT_CODES.SLEEP_TIMER_SET:
      return formatTemplate(SLEEP_TIMER_SET_TEMPLATE, { minutes: result.minutes ?? 0 });
    case RESULT_CODES.SLEEP_TIMER_CANCELLED:
      return SLEEP_TIMER_CANCELLED_RESPONSE;
    case RESULT_CODES.RESTRICTED_CHANNEL_ADDED:
      return formatTemplate(RESTRICTED_CHANNEL_ADDED_TEMPLATE, { channel: result.channel });
    case RESULT_CODES.RESTRICTED_CHANNEL_REMOVED:
      return formatTemplate(RESTRICTED_CHANNEL_REMOVED_TEMPLATE, { channel: result.channel });
    case RESULT_CODES.RESTRICTED_CHANNELS_CLEARED:
      return RESTRICTED_CHANNELS_CLEARED_RESPONSE;
    default:
      return null;
  }
}

export function buildReply(result) {
  if (!result.ok) {
    return {
      content: buildFailureContent(result),
      flags: MessageFlags.Ephemeral,
    };
  }

  if (result.code === RESULT_CODES.QUEUE && result.queue) {
    return { embeds: [buildQueueEmbed(result.queue)] };
  }

  if (result.code === RESULT_CODES.PLAY_ADDED && result.song) {
    return { embeds: [buildSongEmbed(result.song)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.TRACK_INSERTED && result.song) {
    return { embeds: [buildSongEmbed(result.song)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.NOW_PLAYING && result.song) {
    return { embeds: [buildNowPlayingDetailsEmbed(result)] };
  }

  if (result.code === RESULT_CODES.HISTORY) {
    return { embeds: [buildHistoryEmbed(result.items)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.PLAYLIST_LIST) {
    return { embeds: [buildPlaylistListEmbed(result.playlists)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.PLAYLIST_DETAILS && result.playlist) {
    return { embeds: [buildPlaylistDetailsEmbed(result.playlist)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.SETTINGS_VIEW && result.settings) {
    return { embeds: [buildSettingsEmbed(result.settings)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.RESTRICTED_CHANNELS && result.channels) {
    return {
      embeds: [buildRestrictedChannelsEmbed(result.channels)],
      flags: MessageFlags.Ephemeral,
    };
  }

  // O painel é público: é ele mesmo o controle da sessão no canal.
  if (result.code === RESULT_CODES.PANEL_OPENED) {
    return buildMusicPanelPayload(result.snapshot, result.guildId);
  }

  if (result.code === RESULT_CODES.PLAYLIST_SAVED && result.playlist) {
    return { embeds: [buildPlaylistSavedEmbed(result)], flags: MessageFlags.Ephemeral };
  }

  if (result.code === RESULT_CODES.STATS && result.stats) {
    return { embeds: [buildStatsEmbed(result.stats)], flags: MessageFlags.Ephemeral };
  }

  const content = buildDynamicContent(result) ?? STATIC_MESSAGES[result.code];

  return {
    content: normalizeContent(content),
    flags: MessageFlags.Ephemeral,
  };
}

// O menu de busca é privado: respostas futuras continuam efêmeras.
async function replyWithSearchResults(interaction, payload) {
  const editPayload = { ...payload, flags: MessageFlags.Ephemeral };

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(editPayload);
    return;
  }

  await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
}

export async function replyWithResult(interaction, result, { onSearchResults } = {}) {
  if (result.ok && result.code === RESULT_CODES.SEARCH_RESULTS && result.results?.length > 0) {
    const { customId, payload } = buildSearchPayload(result);

    await replyWithSearchResults(interaction, payload);
    onSearchResults?.({ customId });

    return;
  }

  const payload = buildReply(result);
  const safePayload = hasPayload(payload) ? payload : FAILURE_PAYLOAD;

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(safePayload);
    return;
  }

  await interaction.reply(safePayload);
}

function getMessageId(interaction) {
  return interaction.message?.id ?? null;
}

// O menu original é mantido apenas como prévia; a confirmação é uma mensagem
// separada e a escolha do vídeo acontece nela.
export async function replyWithConfirm(interaction, confirmation) {
  const { customId, payload } = buildConfirmPayload(confirmation);
  const flags = MessageFlags.Ephemeral;

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply({ ...payload, flags });
  } else {
    await interaction.reply({ ...payload, flags });
  }

  return { customId, messageId: getMessageId(interaction) };
}

export async function replyWithSyncPicker(interaction, confirmation) {
  const { payload } = buildSyncPickerPayload(confirmation);

  await interaction.editReply(payload);
}

function buildNoticePayload(errorState) {
  return { content: normalizeContent(errorState?.content) };
}

function getFailureContent(result, errorState) {
  if (!result?.ok) {
    return normalizeContent(result?.message ?? errorState?.content ?? PLAYBACK_FAILED_RESPONSE);
  }

  return normalizeContent(errorState?.content ?? PLAYBACK_FAILED_RESPONSE);
}

function buildFailureUpdatePayload(result, errorState) {
  return {
    content: getFailureContent(result, errorState),
    embeds: [],
    components: [],
  };
}

// Componentes não aceitam flags: a falha vai como follow-up efêmero e a
// mensagem da confirmação é desativada para não permitir novo clique.
async function updateInteraction(interaction, payload) {
  const safePayload = { ...payload };

  if (
    (!safePayload.content || String(safePayload.content).trim() === '') &&
    (!safePayload.embeds || safePayload.embeds.length === 0)
  ) {
    safePayload.content = PLAYBACK_FAILED_RESPONSE;
  }

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(safePayload);
    return;
  }

  await interaction.update(safePayload);
}

export async function dispatchConfirmation(interaction, result, errorState) {
  if (result.ok) {
    await updateInteraction(interaction, buildReply(result));

    return;
  }

  await updateInteraction(interaction, buildFailureUpdatePayload(result, errorState));
  await interaction.followUp({ ...buildNoticePayload(errorState), flags: MessageFlags.Ephemeral });
}

export async function dispatchSyncResult(interaction, result, errorState) {
  if (result.ok) {
    await updateInteraction(interaction, buildReply(result));

    return;
  }

  await updateInteraction(interaction, buildFailureUpdatePayload(result, errorState));
  await interaction
    .followUp({ ...buildNoticePayload(errorState), flags: MessageFlags.Ephemeral })
    .catch(() => undefined);
}

export async function rejectStaleInteraction(interaction, errorState) {
  await interaction.reply({ ...buildNoticePayload(errorState), flags: MessageFlags.Ephemeral });
}
