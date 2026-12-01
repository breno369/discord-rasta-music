import { deleteGuildFile, readGuildFile, writeGuildFile } from './database.js';

const COLLECTION = 'playlists';

function normalizeList(value) {
  return Array.isArray(value) ? value : [];
}

export async function loadAll(guildId) {
  const value = await readGuildFile(COLLECTION, guildId, []);
  return normalizeList(value);
}

export async function saveAll(guildId, playlists) {
  await writeGuildFile(COLLECTION, guildId, normalizeList(playlists));
  return normalizeList(playlists);
}

export async function remove(guildId) {
  await deleteGuildFile(COLLECTION, guildId);
}
