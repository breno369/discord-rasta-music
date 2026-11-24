import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  PING_COMMAND_DESCRIPTION,
  PING_COMMAND_NAME,
  PING_RESPONSE,
} from '../../constants/commands.js';

export const data = new SlashCommandBuilder()
  .setName(PING_COMMAND_NAME)
  .setDescription(PING_COMMAND_DESCRIPTION);

export async function respond(interaction) {
  await interaction.reply({ content: PING_RESPONSE, flags: MessageFlags.Ephemeral });
}
