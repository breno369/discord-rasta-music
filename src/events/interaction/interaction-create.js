import { Events, MessageFlags } from 'discord.js';

import { getCommand } from '../../client/command-loader.js';
import { COMMAND_FAILURE_RESPONSE, UNKNOWN_COMMAND_RESPONSE } from '../../constants/commands.js';
import {
  INTERACTION_ROUTING_FAILED_ERROR,
  UNKNOWN_COMMAND_WARNING,
} from '../../constants/errors.js';
import { logger } from '../../utils/logger.js';
import {
  handleSearchAdd,
  handleSearchSelect,
  isChoiceButton,
  isSearchMenu,
} from './search-select.js';

export const eventName = Events.InteractionCreate;

async function sendFailureResponse(interaction) {
  const payload = {
    content: COMMAND_FAILURE_RESPONSE,
    flags: MessageFlags.Ephemeral,
  };

  try {
    if (interaction.deferred) {
      await interaction.editReply({ content: COMMAND_FAILURE_RESPONSE });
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

function isSearchComponent(interaction) {
  return (
    (interaction.isStringSelectMenu() && isSearchMenu(interaction.customId)) ||
    (interaction.isButton() && isChoiceButton(interaction.customId))
  );
}

// Menus e botões da busca respondem normalmente em menos de 3s; o handler é
// registrado antes da resposta, mas o fluxo só aguarda I/O depois de reconhecer
// a interação (deferUpdate ou editReply dentro de 2s).
async function handleSearchComponent(interaction) {
  try {
    if (interaction.isButton()) {
      await handleSearchAdd(interaction);
      return;
    }

    await handleSearchSelect(interaction);
  } catch (error) {
    logger.error({ err: error, id: interaction.customId }, INTERACTION_ROUTING_FAILED_ERROR);
    await sendFailureResponse(interaction);
  }
}

export async function handler(interaction) {
  if (isSearchComponent(interaction)) {
    await handleSearchComponent(interaction);
    return;
  }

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
