import config from './config.js';
import { createClient, login } from './client/discord-client.js';
import { loadCommands } from './client/command-loader.js';
import { loadEvents } from './client/event-loader.js';
import {
  BOOT_FAILED_ERROR,
  UNCAUGHT_EXCEPTION_ERROR,
  UNHANDLED_REJECTION_ERROR,
} from './constants/errors.js';
import { logger } from './utils/logger.js';

function registerProcessHandlers() {
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, UNHANDLED_REJECTION_ERROR);
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({ err: error }, UNCAUGHT_EXCEPTION_ERROR);
    process.exit(1);
  });
}

async function bootstrap() {
  const token = config.get('token');
  const client = createClient();

  await loadEvents(client);
  client.commands = await loadCommands();
  await login(client, token);
}

registerProcessHandlers();

bootstrap().catch((error) => {
  logger.error({ err: error }, BOOT_FAILED_ERROR);
  process.exitCode = 1;
});
