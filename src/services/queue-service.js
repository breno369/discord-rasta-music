import { getGuild } from '../models/guild.js';

function findQueue(guildId) {
  return getGuild(guildId)?.getPlayer()?.getQueue() ?? null;
}

export function addSong(guildId, song) {
  const queue = findQueue(guildId);

  return queue ? queue.add(song) : 0;
}

export function addSongs(guildId, songs) {
  const queue = findQueue(guildId);

  return queue ? queue.addMany(songs) : 0;
}

export function removeSong(guildId, song) {
  const queue = findQueue(guildId);

  return queue ? queue.remove(song) : false;
}

export function clearQueue(guildId) {
  findQueue(guildId)?.clear();
}

export function clearUpcoming(guildId) {
  const queue = findQueue(guildId);

  return queue ? queue.clearUpcoming() : 0;
}

export function removeUpcomingAt(guildId, position) {
  const queue = findQueue(guildId);

  if (!queue) {
    return null;
  }

  const song = queue.getUpcoming()[position - 1] ?? null;

  if (!song) {
    return null;
  }

  queue.remove(song);

  return song;
}

export function getUpcomingCount(guildId) {
  const queue = findQueue(guildId);

  return queue ? queue.getUpcoming().length : 0;
}

export function shuffleUpcoming(guildId) {
  const queue = findQueue(guildId);

  return queue ? queue.shuffle() : [];
}

export function moveSong(guildId, fromIndex, toIndex) {
  const queue = findQueue(guildId);

  return queue ? queue.move(fromIndex, toIndex) : false;
}

export function getUpcomingSongAt(guildId, position) {
  const queue = findQueue(guildId);

  return queue?.getUpcoming()[position - 1] ?? null;
}

// Base-1 (opções do Discord) convertida para os índices internos da Queue.
export function moveUpcoming(guildId, fromPosition, toPosition) {
  const fromIndex = fromPosition - 1;
  const toIndex = toPosition - 1;
  const song = getUpcomingSongAt(guildId, fromPosition);
  const moved = moveSong(guildId, fromIndex, toIndex);

  return moved ? song : null;
}

export function getAllSongs(guildId) {
  return findQueue(guildId)?.toArray() ?? [];
}

export function getPreviousSong(guildId) {
  const queue = findQueue(guildId);

  return queue?.getHistory().at(-1) ?? null;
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
