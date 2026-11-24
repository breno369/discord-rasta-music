import { Events } from 'discord.js';

import { registerCommands } from '../../client/command-loader.js';
import config from '../../config.js';
import { MISSING_CLIENT_ID_WARNING } from '../../constants/errors.js';
import { logger } from '../../utils/logger.js';

export const eventName = Events.ClientReady;

export async function handler(client) {
  logger.info({ tag: client.user?.tag }, 'Bot is online.');

  const applicationId = config.get('applicationId');

  if (!applicationId) {
    logger.warn(MISSING_CLIENT_ID_WARNING);
    return;
  }

  await registerCommands(config.get('token'), applicationId);
}
