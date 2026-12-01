import { HISTORY_OPERATION_FAILED_ERROR, STORAGE_READ_FAILED_ERROR } from '../constants/errors.js';
import { ERROR_CODES, MAX_HISTORY_ITEMS } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { readGuildFile, writeGuildFile } from '../storage/database.js';

const COLLECTION = 'history';

class HistoryError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'HistoryError';
    this.code = code;
  }
}

function toIsoDate(value) {
  const date = value ? new Date(value) : new Date();

  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

// `playedAt` vem do evento SONG_STARTED; sem ele, vale o `addedAt` da Song.
function normalizeSong(song, { playedAt = null } = {}) {
  return {
    id: song.id,
    title: song.title ?? '',
    author: song.author ?? '',
    duration: song.duration ?? 0,
    url: song.url ?? '',
    streamUrl: song.streamUrl ?? null,
    thumbnail: song.thumbnail ?? '',
    source: song.source ?? '',
    requestedBy: song.requestedBy ?? null,
    addedAt: toIsoDate(playedAt ?? song.addedAt),
  };
}

async function load(guildId) {
  try {
    const value = await readGuildFile(COLLECTION, guildId, []);
    return Array.isArray(value) ? value : [];
  } catch (error) {
    throw new HistoryError(ERROR_CODES.STORAGE_FAILED, STORAGE_READ_FAILED_ERROR, error);
  }
}

async function save(guildId, history) {
  try {
    await writeGuildFile(COLLECTION, guildId, history);
    return history;
  } catch (error) {
    throw new HistoryError(ERROR_CODES.STORAGE_FAILED, HISTORY_OPERATION_FAILED_ERROR, error);
  }
}

export async function add(guildId, song, limit = MAX_HISTORY_ITEMS, { playedAt = null } = {}) {
  if (!guildId || !song) {
    return [];
  }

  const history = await load(guildId);
  const entry = normalizeSong(song, { playedAt });
  const next = [
    entry,
    ...history.filter((item) => item?.url !== entry.url || item?.addedAt !== entry.addedAt),
  ].slice(0, limit);

  return save(guildId, next);
}

export async function get(guildId, limit = MAX_HISTORY_ITEMS) {
  const history = await load(guildId);
  return history.slice(0, limit);
}

export async function clear(guildId) {
  try {
    await writeGuildFile(COLLECTION, guildId, []);
    return 0;
  } catch (error) {
    logger.error({ err: error, guildId }, HISTORY_OPERATION_FAILED_ERROR);
    throw new HistoryError(ERROR_CODES.STORAGE_FAILED, HISTORY_OPERATION_FAILED_ERROR, error);
  }
}
