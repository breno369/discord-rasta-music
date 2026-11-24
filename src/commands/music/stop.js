import { SlashCommandBuilder } from 'discord.js';

import { STOP_COMMAND_DESCRIPTION, STOP_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(STOP_COMMAND_NAME)
  .setDescription(STOP_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.stop(interaction));
}
