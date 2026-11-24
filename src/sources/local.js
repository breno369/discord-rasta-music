import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';
import { SOURCES } from '../constants/settings.js';

function extractFileName(url) {
  const segments = url.pathname.split('/').filter(Boolean);

  return segments.at(-1) ?? url.hostname;
}

export function getMetadata(value) {
  const url = new URL(value);

  return {
    id: value,
    title: decodeURIComponent(extractFileName(url)),
    author: '',
    duration: 0,
    url: value,
    thumbnail: '',
    source: SOURCES.LOCAL,
  };
}

export function search() {
  throw new Error(UNSUPPORTED_SOURCE_ERROR);
}
