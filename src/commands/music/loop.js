import { SlashCommandBuilder } from 'discord.js';

import {
  LOOP_COMMAND_DESCRIPTION,
  LOOP_COMMAND_NAME,
  LOOP_MODE_CHOICES,
  LOOP_MODE_OPTION_DESCRIPTION,
  LOOP_MODE_OPTION_NAME,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(LOOP_COMMAND_NAME)
  .setDescription(LOOP_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(LOOP_MODE_OPTION_NAME)
      .setDescription(LOOP_MODE_OPTION_DESCRIPTION)
      .addChoices(...LOOP_MODE_CHOICES)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.loop(interaction));
}
