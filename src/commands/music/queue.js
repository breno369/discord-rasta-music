import { SlashCommandBuilder } from 'discord.js';

import { QUEUE_COMMAND_DESCRIPTION, QUEUE_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(QUEUE_COMMAND_NAME)
  .setDescription(QUEUE_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.queue(interaction));
}
