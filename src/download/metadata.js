import { PLAYLIST_EMPTY_ERROR, SOURCE_RESOLUTION_ERROR } from '../constants/errors.js';
import {
  MAX_PLAYLIST_ITEMS,
  SOURCES,
  YOUTUBE_WATCH_URL,
  YT_DLP_ARGS,
} from '../constants/settings.js';
import { Song } from '../models/song.js';
import { logger } from '../utils/logger.js';
import { runYtDlp } from './yt-dlp.js';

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

export async function fetchMetadataEntry(input, { source, searchPrefix = '', requestedBy = null }) {
  const output = await runYtDlp([...YT_DLP_ARGS.METADATA, `${searchPrefix}${input}`]);

  try {
    const data = JSON.parse(output);
    const entry = getEntries(data)[0] ?? data;

    return {
      data: entry,
      song: normalizeMetadata(entry, {
        source,
        fallbackUrl: input,
        requestedBy,
      }),
    };
  } catch (error) {
    logger.error({ err: error, source }, SOURCE_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}

export async function fetchMetadata(input, options) {
  const { song } = await fetchMetadataEntry(input, options);

  return song;
}

export async function fetchSearchResults(
  input,
  { source, searchPrefix, limit, requestedBy = null },
) {
  const output = await runYtDlp([...YT_DLP_ARGS.SEARCH, `${searchPrefix}${limit}:${input}`]);

  try {
    const data = JSON.parse(output);

    return getEntries(data)
      .slice(0, limit)
      .map((entry) => normalizePlaylistEntry(entry, { source, fallbackUrl: input, requestedBy }))
      .filter(Boolean);
  } catch (error) {
    logger.error({ err: error, source }, SOURCE_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}

export async function fetchPlaylist(input, { source, requestedBy = null }) {
  const output = await runYtDlp([...YT_DLP_ARGS.PLAYLIST, input]);

  try {
    const data = JSON.parse(output);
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
  } catch (error) {
    logger.error({ err: error, source }, SOURCE_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}
