import { fetchMetadata, fetchPlaylist, fetchSearchResults } from '../download/metadata.js';
import {
  SEARCH_PREFIXES,
  SEARCH_RESULTS_LIMIT,
  SOUNDCLOUD_FALLBACK_SEARCH_LIMIT,
  SOURCES,
} from '../constants/settings.js';

export function search(query, requestedBy = null) {
  return fetchMetadata(query, {
    source: SOURCES.SOUNDCLOUD,
    searchPrefix: `${SEARCH_PREFIXES.SOUNDCLOUD}${SOUNDCLOUD_FALLBACK_SEARCH_LIMIT}:`,
    requestedBy,
  });
}

export function searchMany(query, requestedBy = null, limit = SEARCH_RESULTS_LIMIT) {
  return fetchSearchResults(query, {
    source: SOURCES.SOUNDCLOUD,
    searchPrefix: SEARCH_PREFIXES.SOUNDCLOUD,
    limit,
    requestedBy,
  });
}

function toSearchRecord(song) {
  return {
    song,
    video: {
      id: song.id,
      title: song.title,
      author: song.author,
      url: song.url,
      thumbnail: song.thumbnail,
    },
  };
}

export async function searchRecords(query, requestedBy = null, limit = SEARCH_RESULTS_LIMIT) {
  const songs = await searchMany(query, requestedBy, limit);

  return songs.map(toSearchRecord);
}

export function getMetadata(url, requestedBy = null) {
  return fetchMetadata(url, { source: SOURCES.SOUNDCLOUD, requestedBy });
}

export function searchPlaylist(url, requestedBy = null) {
  return fetchPlaylist(url, { source: SOURCES.SOUNDCLOUD, requestedBy });
}
