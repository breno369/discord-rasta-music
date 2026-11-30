import { VoiceConnectionStatus } from '@discordjs/voice';

import { VOICE_STATE_CHANGE_FAILED_ERROR } from '../constants/errors.js';
import { logger } from '../utils/logger.js';

const connections = new Map();

export function storeConnection(guildId, connection, channelId, onDisconnect) {
  connections.set(guildId, {
    connection,
    channelId,
    onDisconnect,
  });
}

export function getConnection(guildId) {
  return connections.get(guildId)?.connection ?? null;
}

export function getVoiceChannelId(guildId) {
  return connections.get(guildId)?.channelId ?? null;
}

export function updateConnectionChannel(guildId, channelId) {
  const entry = connections.get(guildId);

  if (!entry) {
    return false;
  }

  entry.channelId = channelId;

  return true;
}

export function isConnected(guildId) {
  const connection = getConnection(guildId);

  return connection?.state.status === VoiceConnectionStatus.Ready;
}

export function removeConnection(guildId) {
  return connections.delete(guildId);
}

export function notifyDisconnect(guildId) {
  const entry = connections.get(guildId);

  if (!entry?.onDisconnect) {
    removeConnection(guildId);
    return;
  }

  Promise.resolve()
    .then(() => entry.onDisconnect())
    .catch((error) => {
      logger.error({ err: error, guildId }, VOICE_STATE_CHANGE_FAILED_ERROR);
    })
    .finally(() => {
      removeConnection(guildId);
    });
}
