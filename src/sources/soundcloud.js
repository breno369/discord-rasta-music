import { fetchMetadata, fetchPlaylist, fetchSearchResults } from '../download/metadata.js';
import {
  SEARCH_PREFIXES,
  SEARCH_RESULT_LIMIT,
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

export function searchMany(query, requestedBy = null) {
  return fetchSearchResults(query, {
    source: SOURCES.SOUNDCLOUD,
    searchPrefix: SEARCH_PREFIXES.SOUNDCLOUD,
    limit: SEARCH_RESULT_LIMIT,
    requestedBy,
  });
}

export function getMetadata(url, requestedBy = null) {
  return fetchMetadata(url, { source: SOURCES.SOUNDCLOUD, requestedBy });
}

export function searchPlaylist(url, requestedBy = null) {
  return fetchPlaylist(url, { source: SOURCES.SOUNDCLOUD, requestedBy });
}
