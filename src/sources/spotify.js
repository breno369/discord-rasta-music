import {
  PLAYLIST_EMPTY_ERROR,
  SOURCE_RESOLUTION_ERROR,
  SPOTIFY_RESOLUTION_ERROR,
  SPOTIFY_SOUNDCLOUD_FALLBACK_WARNING,
  SPOTIFY_TRACK_RESOLUTION_ERROR,
  UNSUPPORTED_SOURCE_ERROR,
} from '../constants/errors.js';
import {
  ERROR_CODES,
  MAX_PLAYLIST_ITEMS,
  MILLISECONDS_PER_SECOND,
  SOURCES,
  SPOTIFY_COLLECTION_TYPES,
  SPOTIFY_EMBED_URL,
  SPOTIFY_REQUEST_TIMEOUT_MS,
  SPOTIFY_TRACK_RESOLUTION_CONCURRENCY,
  SPOTIFY_TRACK_TYPE,
} from '../constants/settings.js';
import { Song } from '../models/song.js';
import { logger } from '../utils/logger.js';
import * as soundcloud from './soundcloud.js';
import * as youtube from './youtube.js';

const SPOTIFY_ENTITY_PATTERN =
  /^\/(?:intl-[a-z-]+\/)?(?<type>track|album|playlist)\/(?<id>[A-Za-z0-9]+)/;
const NEXT_DATA_PATTERN =
  /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/;

function createUnsupportedError(message) {
  const error = new Error(message);

  error.code = ERROR_CODES.UNSUPPORTED_SOURCE;

  return error;
}

function parseReference(value) {
  const url = new URL(value);
  const match = url.pathname.match(SPOTIFY_ENTITY_PATTERN);

  if (!match) {
    throw createUnsupportedError(UNSUPPORTED_SOURCE_ERROR);
  }

  return {
    type: match.groups.type,
    id: match.groups.id,
  };
}

function buildEmbedUrl(reference) {
  return new URL(`${reference.type}/${reference.id}`, SPOTIFY_EMBED_URL).href;
}

async function fetchEntity(value) {
  const reference = parseReference(value);

  try {
    const response = await fetch(buildEmbedUrl(reference), {
      signal: AbortSignal.timeout(SPOTIFY_REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`${SPOTIFY_RESOLUTION_ERROR} Status: ${response.status}.`);
    }

    const html = await response.text();
    const match = html.match(NEXT_DATA_PATTERN);

    if (!match) {
      throw new Error(SPOTIFY_RESOLUTION_ERROR);
    }

    const data = JSON.parse(match[1]);
    const entity = data?.props?.pageProps?.state?.data?.entity;

    if (!entity) {
      throw new Error(SPOTIFY_RESOLUTION_ERROR);
    }

    return { reference, entity };
  } catch (error) {
    logger.error({ err: error, url: value }, SPOTIFY_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}

function getImageUrl(entity) {
  const visualImages = entity.visualIdentity?.image ?? [];
  const images = visualImages.length > 0 ? visualImages : (entity.coverArt?.sources ?? []);
  const sorted = [...images].sort(
    (left, right) => (right.maxWidth ?? right.width ?? 0) - (left.maxWidth ?? left.width ?? 0),
  );

  return sorted[0]?.url ?? '';
}

function getArtistName(entity) {
  if (Array.isArray(entity.artists) && entity.artists.length > 0) {
    return entity.artists
      .map((artist) => artist.name)
      .filter(Boolean)
      .join(', ');
  }

  return entity.subtitle ?? '';
}

function toSeconds(duration) {
  const value = Number(duration);

  return Number.isFinite(value) && value > 0 ? Math.round(value / MILLISECONDS_PER_SECOND) : 0;
}

function createSong({ id, title, author, duration, thumbnail, resolved, requestedBy }) {
  return new Song({
    id,
    title,
    author,
    duration,
    url: resolved.url,
    thumbnail,
    source: SOURCES.SPOTIFY,
    requestedBy,
  });
}

async function resolveOnSoundCloud(query, requestedBy, cause) {
  logger.warn({ err: cause, query }, SPOTIFY_SOUNDCLOUD_FALLBACK_WARNING);

  try {
    return await soundcloud.search(query, requestedBy);
  } catch (error) {
    throw new Error(SPOTIFY_TRACK_RESOLUTION_ERROR, { cause: error });
  }
}

async function resolvePlayback(query, requestedBy) {
  try {
    return await youtube.search(query, requestedBy);
  } catch (error) {
    return resolveOnSoundCloud(query, requestedBy, error);
  }
}

async function resolveTrack({ id, title, author, duration, thumbnail, requestedBy }) {
  const query = author ? `${author} - ${title}` : title;
  const resolved = await resolvePlayback(query, requestedBy);

  return createSong({ id, title, author, duration, thumbnail, resolved, requestedBy });
}

function resolveEntityTrack(entity, { requestedBy, thumbnail }) {
  return resolveTrack({
    id: entity.uri ?? entity.id ?? entity.title,
    title: entity.title ?? entity.name,
    author: getArtistName(entity),
    duration: toSeconds(entity.duration),
    thumbnail,
    requestedBy,
  });
}

function resolvePlaylistEntry(entry, { requestedBy, thumbnail }) {
  if (!entry?.title) {
    return null;
  }

  return resolveTrack({
    id: entry.uri ?? entry.id ?? entry.title,
    title: entry.title,
    author: entry.subtitle ?? '',
    duration: toSeconds(entry.duration),
    thumbnail,
    requestedBy,
  });
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = index;

      index += 1;
      results[current] = await mapper(items[current], current);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker());

  await Promise.all(workers);

  return results;
}

export async function search(value, requestedBy = null) {
  const { reference, entity } = await fetchEntity(value);

  if (reference.type !== SPOTIFY_TRACK_TYPE) {
    throw createUnsupportedError(UNSUPPORTED_SOURCE_ERROR);
  }

  return resolveEntityTrack(entity, {
    requestedBy,
    thumbnail: getImageUrl(entity),
  });
}

export function getMetadata(value, requestedBy = null) {
  return search(value, requestedBy);
}

export async function searchPlaylist(value, requestedBy = null) {
  const { reference, entity } = await fetchEntity(value);

  if (!SPOTIFY_COLLECTION_TYPES.includes(reference.type)) {
    throw createUnsupportedError(UNSUPPORTED_SOURCE_ERROR);
  }

  const thumbnail = getImageUrl(entity);
  const entries = Array.isArray(entity.trackList)
    ? entity.trackList.filter((entry) => entry?.title).slice(0, MAX_PLAYLIST_ITEMS)
    : [];
  const results = await mapWithConcurrency(
    entries,
    SPOTIFY_TRACK_RESOLUTION_CONCURRENCY,
    async (entry) => {
      try {
        return await resolvePlaylistEntry(entry, { requestedBy, thumbnail });
      } catch (error) {
        logger.warn({ err: error, title: entry.title }, SPOTIFY_TRACK_RESOLUTION_ERROR);

        return null;
      }
    },
  );
  const songs = results.filter(Boolean);

  if (songs.length === 0) {
    throw new Error(PLAYLIST_EMPTY_ERROR);
  }

  return {
    name: entity.name ?? entity.title ?? '',
    songs,
  };
}
