import { SlashCommandBuilder } from 'discord.js';

import {
  SEEK_COMMAND_DESCRIPTION,
  SEEK_COMMAND_NAME,
  SEEK_TIME_OPTION_DESCRIPTION,
  SEEK_TIME_OPTION_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(SEEK_COMMAND_NAME)
  .setDescription(SEEK_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(SEEK_TIME_OPTION_NAME)
      .setDescription(SEEK_TIME_OPTION_DESCRIPTION)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.seek(interaction));
}
