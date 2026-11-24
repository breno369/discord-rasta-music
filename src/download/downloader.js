import { STREAM_RESOLUTION_ERROR } from '../constants/errors.js';
import { SOURCES, YT_DLP_ARGS } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { clearStreamCache, getStream, setStream } from './cache.js';
import { runYtDlp } from './yt-dlp.js';

function firstNonEmptyLine(output) {
  return output
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
}

export async function resolve(song) {
  if (song.source === SOURCES.LOCAL) {
    return song.url;
  }

  const cached = getStream(song.id);

  if (cached) {
    return cached;
  }

  const output = await runYtDlp([...YT_DLP_ARGS.STREAM, song.url]);
  const streamUrl = firstNonEmptyLine(output);

  if (!streamUrl) {
    logger.error({ songId: song.id }, STREAM_RESOLUTION_ERROR);
    throw new Error(STREAM_RESOLUTION_ERROR);
  }

  setStream(song.id, streamUrl);

  return streamUrl;
}

export async function preload(song) {
  return resolve(song);
}

export function clearCache() {
  clearStreamCache();
}
