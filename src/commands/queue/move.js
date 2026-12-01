import { SlashCommandBuilder } from 'discord.js';

import {
  QUEUE_MOVE_COMMAND_DESCRIPTION,
  QUEUE_MOVE_COMMAND_NAME,
  QUEUE_MOVE_FROM_OPTION_DESCRIPTION,
  QUEUE_MOVE_FROM_OPTION_NAME,
  QUEUE_MOVE_TO_OPTION_DESCRIPTION,
  QUEUE_MOVE_TO_OPTION_NAME,
} from '../../constants/commands.js';
import { MIN_QUEUE_POSITION } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

function addPositionOption(subcommand, name, description) {
  return subcommand.addIntegerOption((option) =>
    option
      .setName(name)
      .setDescription(description)
      .setMinValue(MIN_QUEUE_POSITION)
      .setRequired(true),
  );
}

export const data = addPositionOption(
  addPositionOption(
    new SlashCommandBuilder()
      .setName(QUEUE_MOVE_COMMAND_NAME)
      .setDescription(QUEUE_MOVE_COMMAND_DESCRIPTION),
    QUEUE_MOVE_FROM_OPTION_NAME,
    QUEUE_MOVE_FROM_OPTION_DESCRIPTION,
  ),
  QUEUE_MOVE_TO_OPTION_NAME,
  QUEUE_MOVE_TO_OPTION_DESCRIPTION,
);

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.move(interaction));
}
