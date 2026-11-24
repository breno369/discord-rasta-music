import { STREAM_CACHE_TTL_MS } from '../constants/settings.js';

const streams = new Map();

export function getStream(key) {
  const entry = streams.get(key);

  if (!entry) {
    return null;
  }

  if (entry.expiresAt <= Date.now()) {
    streams.delete(key);
    return null;
  }

  return entry.url;
}

export function setStream(key, url) {
  streams.set(key, {
    url,
    expiresAt: Date.now() + STREAM_CACHE_TTL_MS,
  });
}

export function clearStreamCache() {
  streams.clear();
}
