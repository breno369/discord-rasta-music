import { spawn } from 'node:child_process';

import config from '../config.js';
import { FFMPEG_PROCESS_ERROR } from '../constants/errors.js';
import {
  FFMPEG_ARGS,
  FFMPEG_BINARY,
  FFMPEG_OUTPUT_ARGS,
  FFMPEG_VOLUME_FILTER_ARGUMENT,
  FFMPEG_VOLUME_FILTER_NAME,
} from '../constants/settings.js';
import { logger } from './logger.js';

export function createFfmpegStream(url, volumeScalar) {
  const executable = config.get('ffmpegPath') || FFMPEG_BINARY;
  const volumeFilter = `${FFMPEG_VOLUME_FILTER_NAME}=${volumeScalar}`;
  const argumentsList = [
    ...FFMPEG_ARGS,
    '-i',
    url,
    FFMPEG_VOLUME_FILTER_ARGUMENT,
    volumeFilter,
    ...FFMPEG_OUTPUT_ARGS,
  ];
  const child = spawn(executable, argumentsList, {
    stdio: ['ignore', 'pipe', 'ignore'],
  });

  child.on('error', (error) => {
    logger.error({ err: error }, FFMPEG_PROCESS_ERROR);
    child.stdout.destroy(error);
  });

  return child.stdout;
}
