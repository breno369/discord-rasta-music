import { logger } from '../utils/logger.js';
import { getConnection, removeConnection } from './state.js';

export function disconnect(guildId) {
  const connection = getConnection(guildId);

  if (!connection) {
    return false;
  }

  connection.removeAllListeners();
  connection.destroy();
  removeConnection(guildId);
  logger.info({ guildId }, 'Voice connection destroyed.');

  return true;
}
