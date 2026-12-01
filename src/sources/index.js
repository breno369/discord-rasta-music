import path from 'node:path';

import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';
import {
  AUDIO_FILE_EXTENSIONS,
  ERROR_CODES,
  SEARCHABLE_SOURCES,
  SOURCE_AUTO,
  SOURCE_HOSTNAMES,
  SOURCES,
  SPOTIFY_COLLECTION_TYPES,
  SPOTIFY_TRACK_TYPE,
} from '../constants/settings.js';
import * as local from './local.js';
import * as soundcloud from './soundcloud.js';
import * as spotify from './spotify.js';
import * as youtube from './youtube.js';

const providers = Object.freeze({
  [SOURCES.YOUTUBE]: youtube,
  [SOURCES.SOUNDCLOUD]: soundcloud,
  [SOURCES.SPOTIFY]: spotify,
  [SOURCES.LOCAL]: local,
});

function createUnsupportedError(cause) {
  const error = new Error(UNSUPPORTED_SOURCE_ERROR, cause ? { cause } : undefined);

  error.code = ERROR_CODES.UNSUPPORTED_SOURCE;

  return error;
}

function getProvider(source) {
  const provider = providers[source];

  if (!provider) {
    throw createUnsupportedError();
  }

  return provider;
}

function parseHttpUrl(value) {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

function findHostSource(hostname) {
  const entries = Object.entries(SOURCE_HOSTNAMES);
  const match = entries.find(([, hosts]) =>
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)),
  );

  return match ? SOURCES[match[0]] : null;
}

function isYouTubePlaylist(url) {
  return url.searchParams.has('list') || url.pathname.startsWith('/playlist');
}

function isSoundCloudPlaylist(url) {
  return url.pathname.includes('/sets/');
}

function getSpotifyType(url) {
  const segments = url.pathname.split('/').filter(Boolean);

  return (
    segments.find(
      (segment) => segment === SPOTIFY_TRACK_TYPE || SPOTIFY_COLLECTION_TYPES.includes(segment),
    ) ?? ''
  );
}

function isDirectAudioUrl(url) {
  return AUDIO_FILE_EXTENSIONS.includes(path.extname(url.pathname).toLowerCase());
}

function detectUrlSource(url, value) {
  const source = findHostSource(url.hostname);

  if (source === SOURCES.YOUTUBE) {
    return {
      source,
      kind: isYouTubePlaylist(url) ? 'playlist' : 'song',
      value,
    };
  }

  if (source === SOURCES.SOUNDCLOUD) {
    return {
      source,
      kind: isSoundCloudPlaylist(url) ? 'playlist' : 'song',
      value,
    };
  }

  if (source === SOURCES.SPOTIFY) {
    return {
      source,
      kind: SPOTIFY_COLLECTION_TYPES.includes(getSpotifyType(url)) ? 'playlist' : 'song',
      value,
    };
  }

  if (isDirectAudioUrl(url)) {
    return { source: SOURCES.LOCAL, kind: 'song', value };
  }

  throw createUnsupportedError();
}

function isLocalFilePath(value) {
  return AUDIO_FILE_EXTENSIONS.includes(path.extname(value).toLowerCase());
}

export function detectSource(value) {
  const url = parseHttpUrl(value);

  if (url) {
    return detectUrlSource(url, value);
  }

  if (value.startsWith('file://') || isLocalFilePath(value)) {
    return { source: SOURCES.LOCAL, kind: 'song', value };
  }

  if (value.includes('://')) {
    throw createUnsupportedError();
  }

  return { source: SOURCES.YOUTUBE, kind: 'search', value };
}

export function search(query, source = SOURCES.YOUTUBE, requestedBy = null) {
  return getProvider(source).search(query, requestedBy);
}

export function searchMany(query, source = SOURCES.YOUTUBE, requestedBy = null, limit) {
  return getProvider(source).searchMany(query, requestedBy, limit);
}

// Resultados de busca como pares (Song, vídeo de prévia) usados pelo /search.
export function searchRecords(query, source = SOURCES.YOUTUBE, requestedBy = null, limit) {
  return getProvider(source).searchRecords(query, requestedBy, limit);
}

// Recomendação do autoplay: sempre no YouTube e nunca repetindo o histórico.
export function pickRecommendation(candidates, recentTitles = []) {
  return youtube.pickRecommendation(candidates, recentTitles);
}

function supportsSearch(source) {
  return typeof getProvider(source)?.searchMany === 'function';
}

// A URL sempre prevalece; a plataforma escolhida vale apenas para termos de busca.
function applySource(target, source) {
  if (target.kind !== 'search' || source === SOURCE_AUTO) {
    return target;
  }

  if (!SEARCHABLE_SOURCES.includes(source)) {
    throw createUnsupportedError();
  }

  return { ...target, source };
}

// Uma URL colada na busca mantém a origem detectada; a plataforma só rege termo de texto.
export function resolveSearchSource(target, source) {
  if (target.kind !== 'search' || source === SOURCE_AUTO) {
    return target.source;
  }

  return supportsSearch(source) ? source : target.source;
}

export function getMetadata(value, source = SOURCES.YOUTUBE, requestedBy = null) {
  return getProvider(source).getMetadata(value, requestedBy);
}

export function searchPlaylist(value, source = SOURCES.YOUTUBE, requestedBy = null) {
  return getProvider(source).searchPlaylist(value, requestedBy);
}

export async function resolveInput(value, { requestedBy = null, source = SOURCE_AUTO } = {}) {
  const target = applySource(detectSource(value), source);
  const provider = getProvider(target.source);

  if (target.kind === 'playlist') {
    const { name = '', songs } = await provider.searchPlaylist(target.value, requestedBy);

    return { playlistName: name, songs };
  }

  const song =
    target.kind === 'search'
      ? await provider.search(target.value, requestedBy)
      : await provider.getMetadata(target.value, requestedBy);

  return { playlistName: null, songs: [song] };
}
