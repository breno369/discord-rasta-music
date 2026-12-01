import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  FIRSTPLAY_COMMAND_DESCRIPTION,
  FIRSTPLAY_COMMAND_NAME,
  FIRSTPLAY_QUERY_OPTION_DESCRIPTION,
  FIRSTPLAY_QUERY_OPTION_NAME,
  FIRSTPLAY_SOURCE_OPTION_DESCRIPTION,
  FIRSTPLAY_SOURCE_OPTION_NAME,
  PLAY_SOURCE_CHOICES,
  SEARCH_SELECTION_FAILED_RESPONSE,
} from '../../constants/commands.js';
import { PLAYBACK_ERROR } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(FIRSTPLAY_COMMAND_NAME)
  .setDescription(FIRSTPLAY_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(FIRSTPLAY_QUERY_OPTION_NAME)
      .setDescription(FIRSTPLAY_QUERY_OPTION_DESCRIPTION)
      .setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName(FIRSTPLAY_SOURCE_OPTION_NAME)
      .setDescription(FIRSTPLAY_SOURCE_OPTION_DESCRIPTION)
      .addChoices(...PLAY_SOURCE_CHOICES),
  );

export async function respond(interaction) {
  try {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await replyWithResult(interaction, await musicService.firstPlay(interaction));
  } catch (error) {
    logger.error({ err: error, command: FIRSTPLAY_COMMAND_NAME }, PLAYBACK_ERROR);
    await interaction
      .editReply({ content: SEARCH_SELECTION_FAILED_RESPONSE })
      .catch((replyError) => {
        logger.error({ err: replyError, command: FIRSTPLAY_COMMAND_NAME }, PLAYBACK_ERROR);
      });
  }
}
