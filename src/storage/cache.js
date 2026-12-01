import { deleteGuildFile, readGuildFile, writeGuildFile } from './database.js';

const COLLECTION = 'cache';

export async function load(guildId) {
  return readGuildFile(COLLECTION, guildId, null);
}

export async function save(guildId, value) {
  return writeGuildFile(COLLECTION, guildId, value);
}

export async function remove(guildId) {
  await deleteGuildFile(COLLECTION, guildId);
}
