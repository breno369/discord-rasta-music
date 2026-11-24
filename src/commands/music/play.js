import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  PLAY_COMMAND_DESCRIPTION,
  PLAY_COMMAND_NAME,
  PLAY_QUERY_OPTION_DESCRIPTION,
  PLAY_QUERY_OPTION_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(PLAY_COMMAND_NAME)
  .setDescription(PLAY_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(PLAY_QUERY_OPTION_NAME)
      .setDescription(PLAY_QUERY_OPTION_DESCRIPTION)
      .setRequired(true),
  );

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  await replyWithResult(interaction, await musicService.play(interaction));
}
