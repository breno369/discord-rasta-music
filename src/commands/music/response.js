import { EmbedBuilder, MessageFlags } from 'discord.js';

import {
  ALREADY_CONNECTED_RESPONSE,
  COMMAND_FAILURE_RESPONSE,
  FAILURE_DETAIL_TEMPLATE,
  JOINED_TEMPLATE,
  LEFT_RESPONSE,
  LOOP_MODE_LABELS,
  LOOP_SET_TEMPLATE,
  PAUSED_RESPONSE,
  PLAY_ADDED_TEMPLATE,
  PLAY_PLAYLIST_ADDED_TEMPLATE,
  PLAYLIST_FALLBACK_NAME,
  QUEUE_CLEARED_TEMPLATE,
  QUEUE_CURRENT_TEMPLATE,
  QUEUE_EMBED_TITLE,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_FOOTER_TEMPLATE,
  QUEUE_ITEM_TEMPLATE,
  QUEUE_REMOVED_TEMPLATE,
  QUEUE_SHUFFLED_TEMPLATE,
  QUEUE_UPCOMING_HEADER,
  RESUMED_RESPONSE,
  SKIPPED_RESPONSE,
  STOPPED_RESPONSE,
  VOLUME_SET_TEMPLATE,
} from '../../constants/commands.js';
import { FAILURE_DETAIL_MAX_LENGTH, RESULT_CODES } from '../../constants/settings.js';
import { formatTemplate, truncateText } from '../../utils/format.js';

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
});

function buildDynamicContent(result) {
  switch (result.code) {
    case RESULT_CODES.PLAY_ADDED:
      return result.song?.title
        ? formatTemplate(PLAY_ADDED_TEMPLATE, { title: truncateText(result.song.title) })
        : null;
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
    case RESULT_CODES.LOOP_SET:
      return formatTemplate(LOOP_SET_TEMPLATE, {
        mode: LOOP_MODE_LABELS[result.mode] ?? result.mode,
      });
    case RESULT_CODES.VOLUME_SET:
      return formatTemplate(VOLUME_SET_TEMPLATE, { volume: result.volume ?? 0 });
    case RESULT_CODES.JOINED:
      return formatTemplate(JOINED_TEMPLATE, { channel: result.channel });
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

  const content = buildDynamicContent(result) ?? STATIC_MESSAGES[result.code];

  return {
    content: normalizeContent(content),
    flags: MessageFlags.Ephemeral,
  };
}

export async function replyWithResult(interaction, result) {
  const payload = buildReply(result);
  const safePayload = hasPayload(payload)
    ? payload
    : { content: COMMAND_FAILURE_RESPONSE, flags: MessageFlags.Ephemeral };

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(safePayload);
    return;
  }

  await interaction.reply(safePayload);
}
