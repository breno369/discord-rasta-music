import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  PLAY_COMMAND_DESCRIPTION,
  PLAY_COMMAND_NAME,
  PLAY_QUERY_OPTION_DESCRIPTION,
  PLAY_QUERY_OPTION_NAME,
  PLAY_SOURCE_CHOICES,
  PLAY_SOURCE_OPTION_DESCRIPTION,
  PLAY_SOURCE_OPTION_NAME,
  SEARCH_SELECTION_FAILED_RESPONSE,
} from '../../constants/commands.js';
import { PLAYBACK_ERROR } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(PLAY_COMMAND_NAME)
  .setDescription(PLAY_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(PLAY_QUERY_OPTION_NAME)
      .setDescription(PLAY_QUERY_OPTION_DESCRIPTION)
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName(PLAY_SOURCE_OPTION_NAME)
      .setDescription(PLAY_SOURCE_OPTION_DESCRIPTION)
      .addChoices(...PLAY_SOURCE_CHOICES),
  );

export async function respond(interaction) {
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await replyWithResult(interaction, await musicService.play(interaction));
  } catch (error) {
    logger.error({ err: error, command: PLAY_COMMAND_NAME }, PLAYBACK_ERROR);
    await interaction
      .editReply({ content: SEARCH_SELECTION_FAILED_RESPONSE })
      .catch((replyError) => {
        logger.error({ err: replyError, command: PLAY_COMMAND_NAME }, PLAYBACK_ERROR);
      });
  }
}
