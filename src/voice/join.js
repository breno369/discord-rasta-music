import { entersState, joinVoiceChannel, VoiceConnectionStatus } from '@discordjs/voice';

import {
  VOICE_CONNECTION_ERROR,
  VOICE_CONNECTION_TIMEOUT_ERROR,
  VOICE_RECONNECT_FAILED_ERROR,
} from '../constants/errors.js';
import { VOICE_CONNECTION_TIMEOUT_MS } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { getConnection, notifyDisconnect, removeConnection, storeConnection } from './state.js';

const watchedConnections = new WeakSet();

function watchConnection(guildId, connection) {
  if (watchedConnections.has(connection)) {
    return;
  }

  watchedConnections.add(connection);

  connection.on('error', (error) => {
    logger.error({ err: error, guildId }, VOICE_CONNECTION_ERROR);
  });
  connection.on(VoiceConnectionStatus.Disconnected, async () => {
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, VOICE_CONNECTION_TIMEOUT_MS),
        entersState(connection, VoiceConnectionStatus.Connecting, VOICE_CONNECTION_TIMEOUT_MS),
      ]);
    } catch (error) {
      logger.error({ err: error, guildId }, VOICE_RECONNECT_FAILED_ERROR);
      connection.destroy();
    }
  });
  connection.on(VoiceConnectionStatus.Destroyed, () => {
    notifyDisconnect(guildId);
  });
}

export async function connect(channel, { onDisconnect } = {}) {
  const guildId = channel.guild.id;
  const connection = joinVoiceChannel({
    guildId,
    channelId: channel.id,
    adapterCreator: channel.guild.voiceAdapterCreator,
    selfDeaf: false,
    selfMute: false,
  });

  storeConnection(guildId, connection, channel.id, onDisconnect);
  watchConnection(guildId, connection);

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, VOICE_CONNECTION_TIMEOUT_MS);
  } catch (error) {
    connection.destroy();
    removeConnection(guildId);
    logger.error({ err: error, guildId }, VOICE_CONNECTION_TIMEOUT_ERROR);
    throw new Error(VOICE_CONNECTION_TIMEOUT_ERROR, { cause: error });
  }

  return connection;
}

export async function reconnect(guildId) {
  const connection = getConnection(guildId);

  if (!connection) {
    throw new Error(VOICE_CONNECTION_ERROR);
  }

  connection.reconnect();

  await entersState(connection, VoiceConnectionStatus.Ready, VOICE_CONNECTION_TIMEOUT_MS);

  return connection;
}
