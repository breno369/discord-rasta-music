import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  HISTORY_CLEAR_SUBCOMMAND,
  HISTORY_CLEAR_SUBCOMMAND_DESCRIPTION,
  HISTORY_COMMAND_DESCRIPTION,
  HISTORY_COMMAND_NAME,
  HISTORY_VIEW_SUBCOMMAND,
  HISTORY_VIEW_SUBCOMMAND_DESCRIPTION,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

export const data = new SlashCommandBuilder()
  .setName(HISTORY_COMMAND_NAME)
  .setDescription(HISTORY_COMMAND_DESCRIPTION)
  .addSubcommand((subcommand) =>
    subcommand.setName(HISTORY_VIEW_SUBCOMMAND).setDescription(HISTORY_VIEW_SUBCOMMAND_DESCRIPTION),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName(HISTORY_CLEAR_SUBCOMMAND)
      .setDescription(HISTORY_CLEAR_SUBCOMMAND_DESCRIPTION),
  );

export async function respond(interaction) {
  const subcommand = interaction.options.getSubcommand();
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  if (subcommand === HISTORY_CLEAR_SUBCOMMAND) {
    await replyWithResult(interaction, await musicService.historyClear(interaction));
    return;
  }

  await replyWithResult(interaction, await musicService.history(interaction));
}
