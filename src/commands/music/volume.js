import { SlashCommandBuilder } from 'discord.js';

import {
  VOLUME_COMMAND_DESCRIPTION,
  VOLUME_COMMAND_NAME,
  VOLUME_LEVEL_OPTION_DESCRIPTION,
  VOLUME_LEVEL_OPTION_NAME,
} from '../../constants/commands.js';
import { MAX_VOLUME, MIN_VOLUME } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(VOLUME_COMMAND_NAME)
  .setDescription(VOLUME_COMMAND_DESCRIPTION)
  .addIntegerOption((option) =>
    option
      .setName(VOLUME_LEVEL_OPTION_NAME)
      .setDescription(VOLUME_LEVEL_OPTION_DESCRIPTION)
      .setMinValue(MIN_VOLUME)
      .setMaxValue(MAX_VOLUME)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.volume(interaction));
}
