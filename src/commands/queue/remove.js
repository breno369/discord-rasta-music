import { SlashCommandBuilder } from 'discord.js';

import {
  QUEUE_POSITION_OPTION_DESCRIPTION,
  QUEUE_POSITION_OPTION_NAME,
  QUEUE_REMOVE_COMMAND_DESCRIPTION,
  QUEUE_REMOVE_COMMAND_NAME,
} from '../../constants/commands.js';
import { MIN_QUEUE_POSITION } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

export const data = new SlashCommandBuilder()
  .setName(QUEUE_REMOVE_COMMAND_NAME)
  .setDescription(QUEUE_REMOVE_COMMAND_DESCRIPTION)
  .addIntegerOption((option) =>
    option
      .setName(QUEUE_POSITION_OPTION_NAME)
      .setDescription(QUEUE_POSITION_OPTION_DESCRIPTION)
      .setMinValue(MIN_QUEUE_POSITION)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.remove(interaction));
}
