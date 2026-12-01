import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  SEARCH_COMMAND_DESCRIPTION,
  SEARCH_COMMAND_NAME,
  SEARCH_QUERY_OPTION_DESCRIPTION,
  SEARCH_QUERY_OPTION_NAME,
  SEARCH_SELECTION_FAILED_RESPONSE,
  SEARCH_SOURCE_CHOICES,
  SEARCH_SOURCE_OPTION_DESCRIPTION,
  SEARCH_SOURCE_OPTION_NAME,
} from '../../constants/commands.js';
import { SEARCH_SELECTION_FAILED_ERROR } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(SEARCH_COMMAND_NAME)
  .setDescription(SEARCH_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(SEARCH_QUERY_OPTION_NAME)
      .setDescription(SEARCH_QUERY_OPTION_DESCRIPTION)
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName(SEARCH_SOURCE_OPTION_NAME)
      .setDescription(SEARCH_SOURCE_OPTION_DESCRIPTION)
      .addChoices(...SEARCH_SOURCE_CHOICES),
  );

async function replyWithError(interaction, error) {
  logger.error({ err: error, command: SEARCH_COMMAND_NAME }, SEARCH_SELECTION_FAILED_ERROR);

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply({ content: SEARCH_SELECTION_FAILED_RESPONSE });
    return;
  }

  await interaction.reply({
    content: SEARCH_SELECTION_FAILED_RESPONSE,
    flags: MessageFlags.Ephemeral,
  });
}

export async function respond(interaction) {
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const result = await musicService.search(interaction);

    await replyWithResult(interaction, result, {
      onSearchResults: (selection) =>
        musicService.registerSearchSelection(interaction, result, selection),
    });
  } catch (error) {
    await replyWithError(interaction, error);
  }
}
