import {
  METADATA_CACHE_HIT_DEBUG,
  PLAYLIST_EMPTY_ERROR,
  SOURCE_RESOLUTION_ERROR,
} from '../constants/errors.js';
import {
  MAX_PLAYLIST_ITEMS,
  METADATA_CACHE_TTL_MS,
  SOURCES,
  YOUTUBE_WATCH_URL,
  YT_DLP_ARGS,
} from '../constants/settings.js';
import { Song } from '../models/song.js';
import { logger } from '../utils/logger.js';
import * as cacheStorage from '../storage/cache.js';
import { createCacheKey } from './cache.js';
import { runYtDlp } from './yt-dlp.js';

const CACHE_NAMESPACE = 'metadata';

function isHttpUrl(value) {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeDuration(value) {
  const duration = Number(value);

  return Number.isFinite(duration) && duration > 0 ? duration : 0;
}

function resolveEntryUrl(entry, { source, fallbackUrl }) {
  const candidate = entry.webpage_url ?? entry.url;

  if (candidate && isHttpUrl(candidate)) {
    return candidate;
  }

  if (source === SOURCES.YOUTUBE) {
    const id = entry.id ?? candidate;

    if (id) {
      return `${YOUTUBE_WATCH_URL}${id}`;
    }
  }

  return candidate ?? fallbackUrl;
}

function resolveThumbnail(entry) {
  return entry.thumbnail ?? entry.thumbnails?.at(-1)?.url ?? '';
}

function getEntries(data) {
  return Array.isArray(data.entries) ? data.entries : [data];
}

export function normalizeMetadata(data, { source, fallbackUrl, requestedBy = null }) {
  const url = isHttpUrl(data.webpage_url) ? data.webpage_url : fallbackUrl;

  return new Song({
    id: data.id ?? url,
    title: data.title ?? data.id ?? url,
    author: data.uploader ?? data.channel ?? data.artist ?? data.creator ?? '',
    duration: normalizeDuration(data.duration),
    url,
    thumbnail: resolveThumbnail(data),
    source,
    requestedBy,
  });
}

export function normalizePlaylistEntry(entry, { source, fallbackUrl, requestedBy = null }) {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const title = entry.title ?? entry.id;

  if (!title) {
    return null;
  }

  const url = resolveEntryUrl(entry, { source, fallbackUrl });

  return new Song({
    id: entry.id ?? url,
    title,
    author: entry.uploader ?? entry.channel ?? entry.artist ?? entry.creator ?? '',
    duration: normalizeDuration(entry.duration),
    url,
    thumbnail: resolveThumbnail(entry),
    source,
    requestedBy,
  });
}

// Metadados de fontes remotas ficam em cache persistente por TTL; o `yt-dlp` só
// é acionado quando não há entrada válida. Arquivos locais nunca são cacheados.
function getCacheKey(operation, { source, input, limit = null }) {
  return createCacheKey([CACHE_NAMESPACE, operation, source, limit, input]);
}

// Arquivos locais mudam no disco e nunca passam pelo cache de metadados.
function isCacheable(source) {
  return source !== SOURCES.LOCAL;
}

async function loadJson({ key, args, source, cache = true }) {
  if (cache && isCacheable(source)) {
    const cached = await cacheStorage.readExpiring(key);

    if (cached) {
      logger.debug({ source, key }, METADATA_CACHE_HIT_DEBUG);

      return cached;
    }
  }

  try {
    const data = JSON.parse(await runYtDlp(args));

    if (cache && isCacheable(source)) {
      await cacheStorage.writeExpiring(key, data, { ttl: METADATA_CACHE_TTL_MS });
    }

    return data;
  } catch (error) {
    logger.error({ err: error, source }, SOURCE_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}

export async function fetchMetadataEntry(
  input,
  { source, searchPrefix = '', requestedBy = null, cache = true },
) {
  const data = await loadJson({
    key: getCacheKey('entry', { source, input }),
    args: [...YT_DLP_ARGS.METADATA, `${searchPrefix}${input}`],
    source,
    cache,
  });
  const entry = getEntries(data)[0] ?? data;

  return {
    data: entry,
    song: normalizeMetadata(entry, {
      source,
      fallbackUrl: input,
      requestedBy,
    }),
  };
}

export async function fetchMetadata(input, options) {
  const { song } = await fetchMetadataEntry(input, options);

  return song;
}

export async function fetchSearchResults(
  input,
  { source, searchPrefix, limit, requestedBy = null, cache = true },
) {
  const data = await loadJson({
    key: getCacheKey('search', { source, input, limit }),
    args: [...YT_DLP_ARGS.SEARCH, `${searchPrefix}${limit}:${input}`],
    source,
    cache,
  });

  return getEntries(data)
    .slice(0, limit)
    .map((entry) => normalizePlaylistEntry(entry, { source, fallbackUrl: input, requestedBy }))
    .filter(Boolean);
}

export async function fetchPlaylist(input, { source, requestedBy = null, cache = true }) {
  const data = await loadJson({
    key: getCacheKey('playlist', { source, input }),
    args: [...YT_DLP_ARGS.PLAYLIST, input],
    source,
    cache,
  });
  const entries = getEntries(data).filter((entry) => entry !== data);
  const songs = entries
    .slice(0, MAX_PLAYLIST_ITEMS)
    .map((entry) => normalizePlaylistEntry(entry, { source, fallbackUrl: input, requestedBy }))
    .filter(Boolean);

  if (songs.length === 0) {
    throw new Error(PLAYLIST_EMPTY_ERROR);
  }

  return {
    name: data.title ?? data.playlist_title ?? '',
    songs,
  };
}
