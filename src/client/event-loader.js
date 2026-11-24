import { EVENT_LOAD_FAILED_ERROR, EVENT_HANDLER_FAILED_ERROR } from '../constants/errors.js';
import { EVENTS_DIRECTORY } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { collectModuleFiles } from '../utils/helpers.js';

export async function loadEvents(client) {
  const files = await collectModuleFiles(EVENTS_DIRECTORY);

  for (const file of files) {
    try {
      const { eventName, handler } = await import(file.href);

      client.on(eventName, async (...args) => {
        try {
          await handler(...args);
        } catch (error) {
          logger.error({ err: error, event: eventName }, EVENT_HANDLER_FAILED_ERROR);
        }
      });

      logger.debug({ event: eventName }, 'Discord event registered.');
    } catch (error) {
      logger.error({ err: error, file: file.pathname }, EVENT_LOAD_FAILED_ERROR);
      throw error;
    }
  }

  return client;
}
