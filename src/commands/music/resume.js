import { SlashCommandBuilder } from 'discord.js';

import { RESUME_COMMAND_DESCRIPTION, RESUME_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(RESUME_COMMAND_NAME)
  .setDescription(RESUME_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.resume(interaction));
}
