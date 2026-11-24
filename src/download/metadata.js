import { SOURCE_RESOLUTION_ERROR } from '../constants/errors.js';
import { YT_DLP_ARGS } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { runYtDlp } from './yt-dlp.js';

export function normalizeMetadata(data, { source, fallbackUrl }) {
  const url = data.webpage_url ?? fallbackUrl;
  const duration = Number(data.duration);

  return {
    id: data.id ?? url,
    title: data.title ?? data.id ?? url,
    author: data.uploader ?? data.channel ?? data.artist ?? '',
    duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
    url,
    thumbnail: data.thumbnail ?? '',
    source,
  };
}

export async function fetchMetadata(input, { source, searchPrefix = '' }) {
  const output = await runYtDlp([...YT_DLP_ARGS.METADATA, `${searchPrefix}${input}`]);

  try {
    const data = JSON.parse(output);

    return normalizeMetadata(data, { source, fallbackUrl: input });
  } catch (error) {
    logger.error({ err: error, source }, SOURCE_RESOLUTION_ERROR);
    throw new Error(SOURCE_RESOLUTION_ERROR, { cause: error });
  }
}
