import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { STATS_COMMAND_DESCRIPTION, STATS_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

export const data = new SlashCommandBuilder()
  .setName(STATS_COMMAND_NAME)
  .setDescription(STATS_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  await replyWithResult(interaction, await musicService.stats(interaction));
}
