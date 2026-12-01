import { DEFAULT_IDLE_TIMEOUT_MS, DEFAULT_VOLUME } from '../constants/settings.js';
import { deleteGuildFile, readGuildFile, writeGuildFile } from './database.js';

const COLLECTION = 'settings';

export function getDefaultSettings() {
  return {
    defaultVolume: DEFAULT_VOLUME,
    idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS,
  };
}

function normalizeSettings(value = {}) {
  const defaults = getDefaultSettings();

  return {
    defaultVolume: Number.isInteger(value.defaultVolume)
      ? value.defaultVolume
      : defaults.defaultVolume,
    idleTimeoutMs: Number.isInteger(value.idleTimeoutMs)
      ? value.idleTimeoutMs
      : defaults.idleTimeoutMs,
  };
}

export async function load(guildId) {
  const value = await readGuildFile(COLLECTION, guildId, null);
  return normalizeSettings(value ?? {});
}

export async function save(guildId, settings) {
  const normalized = normalizeSettings(settings);
  await writeGuildFile(COLLECTION, guildId, normalized);
  return normalized;
}

export async function update(guildId, changes) {
  const current = await load(guildId);
  return save(guildId, { ...current, ...changes });
}

export async function remove(guildId) {
  await deleteGuildFile(COLLECTION, guildId);
}
