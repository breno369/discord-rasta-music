import { SlashCommandBuilder } from 'discord.js';

import {
  REWIND_COMMAND_DESCRIPTION,
  REWIND_COMMAND_NAME,
  REWIND_SECONDS_OPTION_DESCRIPTION,
  REWIND_SECONDS_OPTION_NAME,
} from '../../constants/commands.js';
import { MAX_SEEK_OFFSET_SECONDS, MIN_QUEUE_POSITION } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(REWIND_COMMAND_NAME)
  .setDescription(REWIND_COMMAND_DESCRIPTION)
  .addIntegerOption((option) =>
    option
      .setName(REWIND_SECONDS_OPTION_NAME)
      .setDescription(REWIND_SECONDS_OPTION_DESCRIPTION)
      .setMinValue(MIN_QUEUE_POSITION)
      .setMaxValue(MAX_SEEK_OFFSET_SECONDS)
      .setRequired(false),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.rewind(interaction));
}
