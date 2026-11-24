import { fetchMetadata } from '../download/metadata.js';
import { SEARCH_PREFIXES, SOURCES } from '../constants/settings.js';

export function search(query) {
  return fetchMetadata(query, {
    source: SOURCES.SOUNDCLOUD,
    searchPrefix: SEARCH_PREFIXES.SOUNDCLOUD,
  });
}

export function getMetadata(url) {
  return fetchMetadata(url, { source: SOURCES.SOUNDCLOUD });
}
