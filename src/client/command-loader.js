import { REST, Routes } from 'discord.js';

import {
  COMMAND_LOAD_FAILED_ERROR,
  COMMAND_REGISTRATION_FAILED_ERROR,
} from '../constants/errors.js';
import { COMMANDS_DIRECTORY } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { collectModuleFiles } from '../utils/helpers.js';

const commands = new Map();

export async function loadCommands() {
  const files = await collectModuleFiles(COMMANDS_DIRECTORY);

  for (const file of files) {
    try {
      const command = await import(file.href);

      if (!command.data?.name || typeof command.respond !== 'function') {
        logger.debug({ file: file.pathname }, 'Skipped non-command module.');
        continue;
      }

      commands.set(command.data.name, command);
      logger.debug({ command: command.data.name }, 'Slash command loaded.');
    } catch (error) {
      logger.error({ err: error, file: file.pathname }, COMMAND_LOAD_FAILED_ERROR);
      throw error;
    }
  }

  return commands;
}

export function getCommand(name) {
  return commands.get(name);
}

export function getCommandDefinitions() {
  return [...commands.values()].map(({ data }) => data.toJSON());
}

export async function registerCommands(token, applicationId) {
  const rest = new REST().setToken(token);

  try {
    await rest.put(Routes.applicationCommands(applicationId), {
      body: getCommandDefinitions(),
    });
    logger.info({ count: commands.size }, 'Slash commands registered.');
  } catch (error) {
    logger.error({ err: error }, COMMAND_REGISTRATION_FAILED_ERROR);
    throw error;
  }
}
