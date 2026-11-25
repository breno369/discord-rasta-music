import { VoiceConnectionStatus } from '@discordjs/voice';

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

export function isConnected(guildId) {
  const connection = getConnection(guildId);

  return connection?.state.status === VoiceConnectionStatus.Ready;
}

export function removeConnection(guildId) {
  return connections.delete(guildId);
}

export function notifyDisconnect(guildId) {
  const onDisconnect = connections.get(guildId)?.onDisconnect;

  if (onDisconnect) {
    void onDisconnect();
  }

  removeConnection(guildId);
}
