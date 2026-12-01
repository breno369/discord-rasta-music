import { randomUUID } from 'node:crypto';

import {
  INVALID_PLAYLIST_NAME_ERROR,
  PLAYLIST_ALREADY_EXISTS_ERROR,
  PLAYLIST_FULL_ERROR,
  PLAYLIST_NOT_FOUND_ERROR,
  PLAYLIST_OPERATION_FAILED_ERROR,
  PLAYLIST_SONG_NOT_FOUND_ERROR,
  QUEUE_EMPTY_ERROR,
  STORAGE_READ_FAILED_ERROR,
} from '../constants/errors.js';
import {
  ERROR_CODES,
  MAX_PLAYLIST_SONGS,
  PLAYLIST_NAME_MAX_LENGTH,
} from '../constants/settings.js';
import { Playlist } from '../models/playlist.js';
import { logger } from '../utils/logger.js';
import { loadAll, saveAll } from '../storage/playlists.js';

class PlaylistError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'PlaylistError';
    this.code = code;
  }
}

function normalizeName(name) {
  return typeof name === 'string' ? name.trim() : '';
}

function toPlaylist(record) {
  return new Playlist({
    ...record,
    createdAt: record.createdAt ? new Date(record.createdAt) : new Date(),
    updatedAt: record.updatedAt ? new Date(record.updatedAt) : new Date(),
  });
}

function toRecord(playlist) {
  return {
    id: playlist.id,
    guildId: playlist.guildId,
    name: playlist.name,
    songs: Array.isArray(playlist.songs) ? playlist.songs : [],
    createdBy: playlist.createdBy ?? null,
    createdAt:
      playlist.createdAt instanceof Date ? playlist.createdAt.toISOString() : playlist.createdAt,
    updatedAt:
      playlist.updatedAt instanceof Date ? playlist.updatedAt.toISOString() : playlist.updatedAt,
  };
}

async function loadRecords(guildId) {
  try {
    return await loadAll(guildId);
  } catch (error) {
    throw new PlaylistError(ERROR_CODES.STORAGE_FAILED, STORAGE_READ_FAILED_ERROR, error);
  }
}

async function saveRecords(guildId, records) {
  try {
    await saveAll(guildId, records);
    return records;
  } catch (error) {
    logger.error({ err: error, guildId }, PLAYLIST_OPERATION_FAILED_ERROR);
    throw new PlaylistError(ERROR_CODES.STORAGE_FAILED, PLAYLIST_OPERATION_FAILED_ERROR, error);
  }
}

function assertName(name) {
  const normalized = normalizeName(name);
  if (!normalized || normalized.length > PLAYLIST_NAME_MAX_LENGTH) {
    throw new PlaylistError(ERROR_CODES.INVALID_PLAYLIST_NAME, INVALID_PLAYLIST_NAME_ERROR);
  }
  return normalized;
}

function findIndex(records, name) {
  const normalized = normalizeName(name).toLowerCase();
  return records.findIndex((record) => normalizeName(record.name).toLowerCase() === normalized);
}

export async function create(guildId, name, createdBy = null) {
  const normalizedName = assertName(name);
  const records = await loadRecords(guildId);
  if (findIndex(records, normalizedName) >= 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_ALREADY_EXISTS, PLAYLIST_ALREADY_EXISTS_ERROR);
  }

  const now = new Date().toISOString();
  const playlist = {
    id: randomUUID(),
    guildId,
    name: normalizedName,
    songs: [],
    createdBy,
    createdAt: now,
    updatedAt: now,
  };
  records.push(playlist);
  await saveRecords(guildId, records);
  return toPlaylist(playlist);
}

export async function get(guildId, name) {
  const records = await loadRecords(guildId);
  const index = findIndex(records, assertName(name));
  return index >= 0 ? toPlaylist(records[index]) : null;
}

export async function getAll(guildId) {
  const records = await loadRecords(guildId);
  return records.map(toPlaylist);
}

export async function remove(guildId, name) {
  const records = await loadRecords(guildId);
  const index = findIndex(records, assertName(name));
  if (index < 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
  }
  const [removed] = records.splice(index, 1);
  await saveRecords(guildId, records);
  return toPlaylist(removed);
}

export const deletePlaylist = remove;

export async function rename(guildId, name, newName) {
  const records = await loadRecords(guildId);
  const index = findIndex(records, assertName(name));
  if (index < 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
  }
  const normalizedNewName = assertName(newName);
  const existing = findIndex(records, normalizedNewName);
  if (existing >= 0 && existing !== index) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_ALREADY_EXISTS, PLAYLIST_ALREADY_EXISTS_ERROR);
  }

  records[index] = {
    ...records[index],
    name: normalizedNewName,
    updatedAt: new Date().toISOString(),
  };
  await saveRecords(guildId, records);
  return toPlaylist(records[index]);
}

function normalizeSong(song) {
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
    addedAt: song.addedAt ? new Date(song.addedAt).toISOString() : new Date().toISOString(),
  };
}

export async function addSong(guildId, name, song) {
  const records = await loadRecords(guildId);
  const index = findIndex(records, assertName(name));
  if (index < 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
  }
  const playlist = records[index];
  const songs = Array.isArray(playlist.songs) ? playlist.songs : [];
  if (songs.length >= MAX_PLAYLIST_SONGS) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_FULL, PLAYLIST_FULL_ERROR);
  }

  songs.push(normalizeSong(song));
  records[index] = { ...playlist, songs, updatedAt: new Date().toISOString() };
  await saveRecords(guildId, records);
  return toPlaylist(records[index]);
}

export async function removeSong(guildId, name, position) {
  const records = await loadRecords(guildId);
  const index = findIndex(records, assertName(name));
  if (index < 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_NOT_FOUND, PLAYLIST_NOT_FOUND_ERROR);
  }
  const playlist = records[index];
  const songs = Array.isArray(playlist.songs) ? playlist.songs : [];
  const songIndex = position - 1;
  if (songIndex < 0 || songIndex >= songs.length) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_SONG_NOT_FOUND, PLAYLIST_SONG_NOT_FOUND_ERROR);
  }
  const [removedSong] = songs.splice(songIndex, 1);
  records[index] = { ...playlist, songs, updatedAt: new Date().toISOString() };
  await saveRecords(guildId, records);
  return { playlist: toPlaylist(records[index]), song: removedSong };
}

function assertSaveableSongs(songs) {
  const records = (Array.isArray(songs) ? songs : []).filter((song) => song?.id || song?.url);

  if (records.length === 0) {
    throw new PlaylistError(ERROR_CODES.QUEUE_EMPTY, QUEUE_EMPTY_ERROR);
  }

  return records;
}

// Salva a fila inteira (música atual + próximas): sem `overwrite` as faixas são
// anexadas ao final da playlist existente; com `overwrite` o conteúdo atual é
// substituído e a playlist é criada quando ainda não existe.
export async function saveFromQueue(
  guildId,
  name,
  songs,
  { overwrite = false, createdBy = null } = {},
) {
  const normalizedName = assertName(name);
  const incoming = assertSaveableSongs(songs);
  const records = await loadRecords(guildId);
  const index = findIndex(records, normalizedName);
  const now = new Date().toISOString();

  if (index < 0) {
    const playlist = {
      id: randomUUID(),
      guildId,
      name: normalizedName,
      songs: incoming.map(normalizeSong),
      createdBy,
      createdAt: now,
      updatedAt: now,
    };

    records.push(playlist);
    await saveRecords(guildId, records);

    return { playlist: toPlaylist(playlist), added: incoming.length, overwritten: false };
  }

  const playlist = records[index];
  const existing = overwrite ? [] : Array.isArray(playlist.songs) ? playlist.songs : [];
  const available = MAX_PLAYLIST_SONGS - existing.length;

  if (available <= 0) {
    throw new PlaylistError(ERROR_CODES.PLAYLIST_FULL, PLAYLIST_FULL_ERROR);
  }

  const added = incoming.slice(0, available).map(normalizeSong);

  records[index] = {
    ...playlist,
    songs: [...existing, ...added],
    updatedAt: now,
  };
  await saveRecords(guildId, records);

  return {
    playlist: toPlaylist(records[index]),
    added: added.length,
    overwritten: overwrite,
  };
}

export function toSongRecords(playlist) {
  return (playlist?.songs ?? []).map(normalizeSong);
}

export function serialize(playlist) {
  return toRecord(playlist);
}
