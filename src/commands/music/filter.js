import { SlashCommandBuilder } from 'discord.js';

import {
  AUDIO_FILTER_CHOICES,
  AUDIO_FILTER_OPTION_DESCRIPTION,
  AUDIO_FILTER_OPTION_NAME,
  AUDIO_FILTER_SPEED_OPTION_DESCRIPTION,
  AUDIO_FILTER_SPEED_OPTION_NAME,
  FILTER_COMMAND_DESCRIPTION,
  FILTER_COMMAND_NAME,
} from '../../constants/commands.js';
import { MAX_PLAYBACK_SPEED, MIN_PLAYBACK_SPEED } from '../../constants/settings.js';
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
  )
  .addNumberOption((option) =>
    option
      .setName(AUDIO_FILTER_SPEED_OPTION_NAME)
      .setDescription(AUDIO_FILTER_SPEED_OPTION_DESCRIPTION)
      .setMinValue(MIN_PLAYBACK_SPEED)
      .setMaxValue(MAX_PLAYBACK_SPEED)
      .setRequired(false),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.filter(interaction));
}
