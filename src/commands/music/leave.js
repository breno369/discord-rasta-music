import { SlashCommandBuilder } from 'discord.js';

import { LEAVE_COMMAND_DESCRIPTION, LEAVE_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(LEAVE_COMMAND_NAME)
  .setDescription(LEAVE_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.leave(interaction));
}
