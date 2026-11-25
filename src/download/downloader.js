import { SOURCES } from '../constants/settings.js';
import { clearStreamCache } from './cache.js';
import { createYtDlpAudioStream } from './yt-dlp.js';

export async function resolve(song) {
  if (song.source === SOURCES.LOCAL) {
    return song.url;
  }

  return createYtDlpAudioStream(song.url);
}

export async function preload(song) {
  return resolve(song);
}

export function clearCache() {
  clearStreamCache();
}
