import { Events, MessageFlags } from 'discord.js';

import { getCommand } from '../../client/command-loader.js';
import {
  COMMAND_FAILURE_RESPONSE,
  HELP_COMMAND_CATEGORIES,
  UNKNOWN_COMMAND_RESPONSE,
  VALIDATION_RESPONSES,
} from '../../constants/commands.js';
import {
  INTERACTION_ROUTING_FAILED_ERROR,
  UNKNOWN_COMMAND_WARNING,
  VALIDATION_FAILED_WARNING,
} from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { ValidationError } from '../../validators/command.js';
import { handlePanelControl, isPanelButton } from './panel-control.js';
import {
  handleSearchAdd,
  handleSearchSelect,
  isChoiceButton,
  isSearchMenu,
} from './search-select.js';

// Comandos restringíveis por `/restrictchannels`: música e fila, sempre pela
// categoria do `/help`. Comandos administrativos e utilidades passam direto.
const RESTRICTED_HELP_CATEGORIES = Object.freeze(['music', 'queue']);

function serializeOptions(options = []) {
  return options.map((option) => ({
    name: option.name,
    value: option.value ?? null,
    ...(option.options?.length ? { options: serializeOptions(option.options) } : {}),
  }));
}

function getSubcommand(interaction) {
  try {
    return interaction.options.getSubcommand(false);
  } catch {
    return null;
  }
}

export const eventName = Events.InteractionCreate;

async function sendContent(interaction, content) {
  const payload = { content, flags: MessageFlags.Ephemeral };

  try {
    if (interaction.deferred) {
      await interaction.editReply({ content });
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

function sendFailureResponse(interaction) {
  return sendContent(interaction, COMMAND_FAILURE_RESPONSE);
}

function isSearchComponent(interaction) {
  return (
    (interaction.isStringSelectMenu() && isSearchMenu(interaction.customId)) ||
    (interaction.isButton() && isChoiceButton(interaction.customId))
  );
}

function isRestrictedCommand(commandName) {
  return RESTRICTED_HELP_CATEGORIES.includes(HELP_COMMAND_CATEGORIES[commandName]);
}

// A restrição é verificada antes de o comando tocar em fila, voz ou planilhas;
// sem canais permitidos, a sessão inteira de música fica liberada.
async function assertCommandAllowed(interaction, commandName) {
  if (isRestrictedCommand(commandName)) {
    await musicService.assertChannelAllowed(interaction);
  }
}

async function handlePanelComponent(interaction) {
  try {
    await handlePanelControl(interaction);
  } catch (error) {
    logger.error(
      {
        err: error,
        customId: interaction.customId,
        guildId: interaction.guildId,
        userId: interaction.user.id,
      },
      INTERACTION_ROUTING_FAILED_ERROR,
    );
  }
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
    logger.error(
      {
        err: error,
        customId: interaction.customId,
        values: interaction.values ?? null,
        guildId: interaction.guildId,
        userId: interaction.user.id,
      },
      INTERACTION_ROUTING_FAILED_ERROR,
    );
    await sendFailureResponse(interaction);
  }
}

export async function handler(interaction) {
  if (interaction.isButton() && isPanelButton(interaction.customId)) {
    await handlePanelComponent(interaction);
    return;
  }

  if (isSearchComponent(interaction)) {
    logger.info(
      {
        componentType: interaction.componentType,
        customId: interaction.customId,
        values: interaction.values ?? null,
        guildId: interaction.guildId,
        channelId: interaction.channelId,
        userId: interaction.user.id,
      },
      'Interaction component received.',
    );
    await handleSearchComponent(interaction);
    return;
  }

  if (!interaction.isChatInputCommand()) {
    return;
  }

  const subcommand = getSubcommand(interaction);
  const options = serializeOptions(interaction.options.data);

  logger.info(
    {
      command: interaction.commandName,
      subcommand,
      options,
      guildId: interaction.guildId,
      channelId: interaction.channelId,
      userId: interaction.user.id,
    },
    'Slash command received.',
  );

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
    await assertCommandAllowed(interaction, interaction.commandName);
    await command.respond(interaction);
  } catch (error) {
    const context = {
      err: error,
      command: interaction.commandName,
      options,
      guildId: interaction.guildId,
      userId: interaction.user.id,
    };

    if (error instanceof ValidationError) {
      logger.warn(context, VALIDATION_FAILED_WARNING);
      await sendContent(interaction, VALIDATION_RESPONSES[error.code] ?? COMMAND_FAILURE_RESPONSE);
      return;
    }

    logger.error(context, INTERACTION_ROUTING_FAILED_ERROR);
    await sendFailureResponse(interaction);
  }
}
