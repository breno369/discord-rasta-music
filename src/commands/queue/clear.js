import { SlashCommandBuilder } from 'discord.js';

import {
  QUEUE_CLEAR_COMMAND_DESCRIPTION,
  QUEUE_CLEAR_COMMAND_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

export const data = new SlashCommandBuilder()
  .setName(QUEUE_CLEAR_COMMAND_NAME)
  .setDescription(QUEUE_CLEAR_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.clear(interaction));
}
