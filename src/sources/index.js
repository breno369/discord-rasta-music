import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';
import { SOURCES } from '../constants/settings.js';
import * as local from './local.js';
import * as soundcloud from './soundcloud.js';
import * as spotify from './spotify.js';
import * as youtube from './youtube.js';

const sources = Object.freeze({
  [SOURCES.YOUTUBE]: youtube,
  [SOURCES.SOUNDCLOUD]: soundcloud,
  [SOURCES.SPOTIFY]: spotify,
  [SOURCES.LOCAL]: local,
});

export function search(query, source = SOURCES.YOUTUBE) {
  const provider = sources[source];

  if (!provider) {
    throw new Error(UNSUPPORTED_SOURCE_ERROR);
  }

  return provider.search(query);
}

export function getMetadata(url, source = SOURCES.YOUTUBE) {
  const provider = sources[source];

  if (!provider) {
    throw new Error(UNSUPPORTED_SOURCE_ERROR);
  }

  return provider.getMetadata(url);
}

export function resolveInput(input) {
  if (input.type === 'search') {
    return search(input.value, input.source);
  }

  return getMetadata(input.value, input.source);
}

export function searchPlaylist() {
  throw new Error(UNSUPPORTED_SOURCE_ERROR);
}
