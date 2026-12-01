import { SlashCommandBuilder } from 'discord.js';

import {
  NOWPLAYING_COMMAND_DESCRIPTION,
  NOWPLAYING_COMMAND_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(NOWPLAYING_COMMAND_NAME)
  .setDescription(NOWPLAYING_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.nowPlaying(interaction));
}
