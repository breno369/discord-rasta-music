import {
  DEFAULT_ALLOWED_TEXT_CHANNEL_IDS,
  DEFAULT_ANNOUNCE_NOW_PLAYING,
  DEFAULT_AUTOPLAY,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_TWENTY_FOUR_SEVEN,
  DEFAULT_VOLUME,
} from '../constants/settings.js';
import { deleteGuildFile, readGuildFile, writeGuildFile } from './database.js';

const COLLECTION = 'settings';

export function getDefaultSettings() {
  return {
    defaultVolume: DEFAULT_VOLUME,
    idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS,
    twentyFourSeven: DEFAULT_TWENTY_FOUR_SEVEN,
    autoplay: DEFAULT_AUTOPLAY,
    announceNowPlaying: DEFAULT_ANNOUNCE_NOW_PLAYING,
    allowedTextChannelIds: [...DEFAULT_ALLOWED_TEXT_CHANNEL_IDS],
  };
}

function pickInteger(value, fallback) {
  return Number.isInteger(value) ? value : fallback;
}

function pickBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

// Só ids de canal em texto, sem repetição: o arquivo pode ter sido editado à mão.
function normalizeChannelIds(value) {
  if (!Array.isArray(value)) {
    return [...DEFAULT_ALLOWED_TEXT_CHANNEL_IDS];
  }

  return [...new Set(value.filter((id) => typeof id === 'string' && id.trim() !== ''))];
}

function normalizeSettings(value = {}) {
  const defaults = getDefaultSettings();

  return {
    defaultVolume: pickInteger(value.defaultVolume, defaults.defaultVolume),
    idleTimeoutMs: pickInteger(value.idleTimeoutMs, defaults.idleTimeoutMs),
    twentyFourSeven: pickBoolean(value.twentyFourSeven, defaults.twentyFourSeven),
    autoplay: pickBoolean(value.autoplay, defaults.autoplay),
    announceNowPlaying: pickBoolean(value.announceNowPlaying, defaults.announceNowPlaying),
    allowedTextChannelIds: normalizeChannelIds(value.allowedTextChannelIds),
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
