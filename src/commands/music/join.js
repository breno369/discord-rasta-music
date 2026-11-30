import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { JOIN_COMMAND_DESCRIPTION, JOIN_COMMAND_NAME } from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(JOIN_COMMAND_NAME)
  .setDescription(JOIN_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  await replyWithResult(interaction, await musicService.join(interaction));
}
