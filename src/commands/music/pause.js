import { SlashCommandBuilder } from 'discord.js';

import { PAUSE_COMMAND_DESCRIPTION, PAUSE_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(PAUSE_COMMAND_NAME)
  .setDescription(PAUSE_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.pause(interaction));
}
