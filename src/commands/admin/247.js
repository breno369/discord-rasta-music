import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  TWENTY_FOUR_SEVEN_COMMAND_DESCRIPTION,
  TWENTY_FOUR_SEVEN_COMMAND_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { validateAdminPermission } from '../../validators/permissions.js';
import { replyWithResult } from '../music/response.js';
import { replyWithAdminCheck } from './guard.js';

export const data = new SlashCommandBuilder()
  .setName(TWENTY_FOUR_SEVEN_COMMAND_NAME)
  .setDescription(TWENTY_FOUR_SEVEN_COMMAND_DESCRIPTION);

// `/247`: alterna o modo que mantém o bot na call sem sair por inatividade.
export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const allowed = await replyWithAdminCheck(interaction, TWENTY_FOUR_SEVEN_COMMAND_NAME, () =>
    validateAdminPermission(interaction),
  );

  if (!allowed) {
    return;
  }

  await replyWithResult(interaction, await musicService.twentyFourSeven(interaction));
}
