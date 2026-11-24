import config from './config.js';
import { createClient, login } from './client/discord-client.js';
import { loadCommands } from './client/command-loader.js';
import { loadEvents } from './client/event-loader.js';
import { BOOT_FAILED_ERROR } from './constants/errors.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  const token = config.get('token');
  const client = createClient();

  await loadEvents(client);
  await loadCommands();
  await login(client, token);
}

bootstrap().catch((error) => {
  logger.error({ err: error }, BOOT_FAILED_ERROR);
  process.exitCode = 1;
});
