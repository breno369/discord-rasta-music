import { EmbedBuilder } from 'discord.js';

import {
  COMMAND_FAILURE_RESPONSE,
  PAUSED_RESPONSE,
  PLAY_ADDED_TEMPLATE,
  QUEUE_CURRENT_TEMPLATE,
  QUEUE_EMBED_TITLE,
  QUEUE_EMPTY_RESPONSE,
  QUEUE_FOOTER_TEMPLATE,
  QUEUE_ITEM_TEMPLATE,
  QUEUE_UPCOMING_HEADER,
  RESUMED_RESPONSE,
  SKIPPED_RESPONSE,
  STOPPED_RESPONSE,
} from '../../constants/commands.js';
import { RESULT_CODES } from '../../constants/settings.js';
import { formatTemplate, truncateText } from '../../utils/format.js';

function buildQueueEmbed(queue) {
  const sections = [];

  if (queue.current) {
    sections.push(
      formatTemplate(QUEUE_CURRENT_TEMPLATE, { title: truncateText(queue.current.title) }),
    );
  }

  if (queue.upcoming.length > 0) {
    sections.push(QUEUE_UPCOMING_HEADER);
    queue.upcoming.forEach((song, index) => {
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

export function buildReply(result) {
  if (!result.ok) {
    return { content: result.message, ephemeral: true };
  }

  const messages = Object.freeze({
    [RESULT_CODES.PLAY_ADDED]: formatTemplate(PLAY_ADDED_TEMPLATE, {
      title: truncateText(result.song.title),
    }),
    [RESULT_CODES.PAUSED]: PAUSED_RESPONSE,
    [RESULT_CODES.RESUMED]: RESUMED_RESPONSE,
    [RESULT_CODES.SKIPPED]: SKIPPED_RESPONSE,
    [RESULT_CODES.STOPPED]: STOPPED_RESPONSE,
  });

  if (result.code === RESULT_CODES.QUEUE) {
    return { embeds: [buildQueueEmbed(result.queue)] };
  }

  return { content: messages[result.code] ?? COMMAND_FAILURE_RESPONSE, ephemeral: true };
}

export async function replyWithResult(interaction, result) {
  await interaction.reply(buildReply(result));
}
