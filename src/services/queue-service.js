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

// Faixas descartadas pelo `skipTo`: tudo entre a atual e a alvo.
export function countSkipped(position) {
  return Math.max(0, position - 2);
}

// Posição base-1 contando a atual como 1; o Player toca a faixa alvo sem passar
// pela seleção automática, como faz em `/previous`.
export function skipToPosition(guildId, position) {
  return findQueue(guildId)?.skipTo(position) ?? null;
}

export function removeDuplicates(guildId) {
  return findQueue(guildId)?.removeDuplicates() ?? 0;
}

// Entra no topo das próximas: a música toca logo depois da atual.
export function addFirst(guildId, song) {
  return findQueue(guildId)?.unshift(song) ?? 0;
}

export function getAllSongs(guildId) {
  return findQueue(guildId)?.toArray() ?? [];
}

export function getPreviousSong(guildId) {
  const queue = findQueue(guildId);

  return queue?.getHistory().at(-1) ?? null;
}

// Histórico da sessão (cópia), do mais antigo ao mais recente.
export function getHistory(guildId) {
  return findQueue(guildId)?.getHistory() ?? [];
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
