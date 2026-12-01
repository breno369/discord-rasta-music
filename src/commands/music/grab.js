import { SlashCommandBuilder } from 'discord.js';

import { GRAB_COMMAND_DESCRIPTION, GRAB_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(GRAB_COMMAND_NAME)
  .setDescription(GRAB_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.grab(interaction));
}
