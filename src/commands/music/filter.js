import { SlashCommandBuilder } from 'discord.js';

import {
  AUDIO_FILTER_CHOICES,
  AUDIO_FILTER_OPTION_DESCRIPTION,
  AUDIO_FILTER_OPTION_NAME,
  FILTER_COMMAND_DESCRIPTION,
  FILTER_COMMAND_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(FILTER_COMMAND_NAME)
  .setDescription(FILTER_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(AUDIO_FILTER_OPTION_NAME)
      .setDescription(AUDIO_FILTER_OPTION_DESCRIPTION)
      .addChoices(...AUDIO_FILTER_CHOICES)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.filter(interaction));
}
