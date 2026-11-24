import { SlashCommandBuilder } from 'discord.js';

import { SKIP_COMMAND_DESCRIPTION, SKIP_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(SKIP_COMMAND_NAME)
  .setDescription(SKIP_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.skip(interaction));
}
