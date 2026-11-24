import { Events, MessageFlags } from 'discord.js';

import { getCommand } from '../../client/command-loader.js';
import { COMMAND_FAILURE_RESPONSE, UNKNOWN_COMMAND_RESPONSE } from '../../constants/commands.js';
import {
  INTERACTION_ROUTING_FAILED_ERROR,
  UNKNOWN_COMMAND_WARNING,
} from '../../constants/errors.js';
import { logger } from '../../utils/logger.js';

export const eventName = Events.InteractionCreate;

async function sendFailureResponse(interaction) {
  const payload = {
    content: COMMAND_FAILURE_RESPONSE,
    flags: MessageFlags.Ephemeral,
  };

  try {
    if (interaction.deferred) {
      await interaction.editReply(payload);
      return;
    }

    if (interaction.replied) {
      await interaction.followUp(payload);
      return;
    }

    await interaction.reply(payload);
  } catch (error) {
    logger.error(
      { err: error, command: interaction.commandName },
      INTERACTION_ROUTING_FAILED_ERROR,
    );
  }
}

export async function handler(interaction) {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  const command = getCommand(interaction.commandName);

  if (!command) {
    logger.warn({ command: interaction.commandName }, UNKNOWN_COMMAND_WARNING);
    await interaction.reply({
      content: UNKNOWN_COMMAND_RESPONSE,
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  try {
    await command.respond(interaction);
  } catch (error) {
    logger.error(
      { err: error, command: interaction.commandName },
      INTERACTION_ROUTING_FAILED_ERROR,
    );
    await sendFailureResponse(interaction);
  }
}
