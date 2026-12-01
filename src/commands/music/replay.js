import { SlashCommandBuilder } from 'discord.js';

import { REPLAY_COMMAND_DESCRIPTION, REPLAY_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(REPLAY_COMMAND_NAME)
  .setDescription(REPLAY_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.replay(interaction));
}
