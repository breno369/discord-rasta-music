import { SlashCommandBuilder } from 'discord.js';

import { AUTOPLAY_COMMAND_DESCRIPTION, AUTOPLAY_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(AUTOPLAY_COMMAND_NAME)
  .setDescription(AUTOPLAY_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.autoplay(interaction));
}
