import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  ANNOUNCE_COMMAND_DESCRIPTION,
  ANNOUNCE_COMMAND_NAME,
  ANNOUNCE_ENABLED_OPTION_DESCRIPTION,
  ANNOUNCE_ENABLED_OPTION_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { validateAdminPermission } from '../../validators/permissions.js';
import { replyWithResult } from '../music/response.js';
import { replyWithAdminCheck } from './guard.js';

export const data = new SlashCommandBuilder()
  .setName(ANNOUNCE_COMMAND_NAME)
  .setDescription(ANNOUNCE_COMMAND_DESCRIPTION)
  .addBooleanOption((option) =>
    option
      .setName(ANNOUNCE_ENABLED_OPTION_NAME)
      .setDescription(ANNOUNCE_ENABLED_OPTION_DESCRIPTION)
      .setRequired(true),
  );

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const allowed = await replyWithAdminCheck(interaction, ANNOUNCE_COMMAND_NAME, () =>
    validateAdminPermission(interaction),
  );

  if (!allowed) {
    return;
  }

  await replyWithResult(interaction, await musicService.announce(interaction));
}
