import { fetchMetadata } from '../download/metadata.js';
import { SEARCH_PREFIXES, SOURCES } from '../constants/settings.js';

export function search(query) {
  return fetchMetadata(query, {
    source: SOURCES.YOUTUBE,
    searchPrefix: SEARCH_PREFIXES.YOUTUBE,
  });
}

export function getMetadata(url) {
  return fetchMetadata(url, { source: SOURCES.YOUTUBE });
}
