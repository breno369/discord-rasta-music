import { getGuild } from '../models/guild.js';

function findQueue(guildId) {
  return getGuild(guildId)?.getPlayer()?.getQueue() ?? null;
}

export function addSong(guildId, song) {
  const queue = findQueue(guildId);

  return queue ? queue.add(song) : 0;
}

export function removeSong(guildId, song) {
  const queue = findQueue(guildId);

  return queue ? queue.remove(song) : false;
}

export function clearQueue(guildId) {
  findQueue(guildId)?.clear();
}

export function moveSong(guildId, fromIndex, toIndex) {
  const queue = findQueue(guildId);

  return queue ? queue.move(fromIndex, toIndex) : false;
}

export function shuffleQueue(guildId) {
  const queue = findQueue(guildId);

  return queue ? queue.shuffle() : [];
}

export function promoteCurrent(guildId) {
  const queue = findQueue(guildId);

  if (!queue || queue.getCurrent()) {
    return null;
  }

  return queue.next();
}

export function discardCurrent(guildId) {
  const queue = findQueue(guildId);

  if (!queue || !queue.getCurrent()) {
    return null;
  }

  return queue.next();
}

export function getQueue(guildId) {
  return findQueue(guildId);
}

export function getSnapshot(guildId, limit) {
  const queue = findQueue(guildId);

  if (!queue) {
    return null;
  }

  return {
    current: queue.getCurrent(),
    upcoming: queue.getUpcoming().slice(0, limit),
    size: queue.size(),
  };
}
