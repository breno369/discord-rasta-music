import { spawn } from 'node:child_process';
import { PassThrough, Readable } from 'node:stream';

import { buildFfmpegFilterChain } from '../audio/filters.js';
import config from '../config.js';
import { FFMPEG_PROCESS_ERROR } from '../constants/errors.js';
import {
  EPIPE_ERROR_CODE,
  FFMPEG_BASE_ARGS,
  FFMPEG_BINARY,
  FFMPEG_INPUT_ARGUMENT,
  FFMPEG_INPUT_PIPE,
  FFMPEG_OUTPUT_ARGS,
  FFMPEG_PROBE_ARGS,
  FFMPEG_RECONNECT_ARGS,
  FFMPEG_STDERR_MAX_LENGTH,
  FFMPEG_SUCCESS_EXIT_CODE,
  FFMPEG_TERMINATION_SIGNAL,
  FFMPEG_VOLUME_FILTER_ARGUMENT,
  NEUTRAL_VOLUME_SCALAR,
} from '../constants/settings.js';
import { logger } from './logger.js';

function collectStderr(child) {
  let stderr = '';

  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    if (stderr.length < FFMPEG_STDERR_MAX_LENGTH) {
      stderr += chunk;
    }
  });

  return () => stderr;
}

function toHexPreview(buffer) {
  if (!buffer || buffer.length === 0) {
    return '';
  }

  return buffer.subarray(0, 32).toString('hex');
}

function describeInput(audioInput) {
  return typeof audioInput === 'string' ? audioInput : null;
}

export function createFfmpegStream(
  audioInput,
  volumeScalar = NEUTRAL_VOLUME_SCALAR,
  filter = undefined,
) {
  const executable = config.get('ffmpegPath') || FFMPEG_BINARY;
  const isPiped = audioInput instanceof Readable;
  const inputArguments = isPiped
    ? [...FFMPEG_PROBE_ARGS, FFMPEG_INPUT_ARGUMENT, FFMPEG_INPUT_PIPE]
    : [...FFMPEG_RECONNECT_ARGS, FFMPEG_INPUT_ARGUMENT, audioInput];
  const argumentsList = [
    ...FFMPEG_BASE_ARGS,
    ...inputArguments,
    FFMPEG_VOLUME_FILTER_ARGUMENT,
    buildFfmpegFilterChain(filter, volumeScalar),
    ...FFMPEG_OUTPUT_ARGS,
  ];
  const child = spawn(executable, argumentsList, {
    stdio: [isPiped ? 'pipe' : 'ignore', 'pipe', 'pipe'],
  });
  const getStderr = collectStderr(child);
  const output = new PassThrough();
  const inputPreviewChunks = [];
  let destroyed = false;
  let stopped = false;
  let inputBytesSeen = 0;

  function fail(error, context = {}) {
    if (stopped) {
      return;
    }

    if (!destroyed) {
      destroyed = true;
      output.destroy(error);
    }

    logger.error(
      { err: error, input: describeInput(audioInput), ...context },
      FFMPEG_PROCESS_ERROR,
    );
  }

  child.stdout.on('error', (error) => {
    fail(error);
  });
  child.stdout.pipe(output, { end: false });

  if (isPiped) {
    audioInput.on('error', (error) => {
      fail(error);
    });

    child.stdin.on('error', (error) => {
      if (error.code === EPIPE_ERROR_CODE) {
        logger.debug(
          { input: describeInput(audioInput) },
          'FFmpeg stdin closed before input ended.',
        );
      } else {
        logger.error({ err: error, input: describeInput(audioInput) }, FFMPEG_PROCESS_ERROR);
      }
      audioInput.destroy();
    });

    audioInput.pipe(child.stdin);

    audioInput.on('data', (chunk) => {
      inputBytesSeen += chunk.length;
      if (inputPreviewChunks.length < 2) {
        inputPreviewChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
    });
  }

  child.on('error', (error) => {
    fail(error);
  });

  child.on('close', (code, signal) => {
    if (code === FFMPEG_SUCCESS_EXIT_CODE && signal === null) {
      output.end();
      return;
    }

    const inputPreview = toHexPreview(Buffer.concat(inputPreviewChunks));
    const stderr = getStderr();
    const error = new Error(`${FFMPEG_PROCESS_ERROR} Exit code: ${code}. Signal: ${signal}.`);
    logger.error(
      {
        err: error,
        code,
        signal,
        stderr,
        ffmpegArgs: argumentsList,
        inputPreviewHex: inputPreview,
        inputBytesSeen,
      },
      FFMPEG_PROCESS_ERROR,
    );

    if (!stopped && !destroyed) {
      destroyed = true;
      output.destroy(error);
    }
  });

  output.on('close', () => {
    stopped = true;

    if (isPiped) {
      audioInput.destroy();
    }

    if (child.exitCode === null && child.signalCode === null) {
      child.kill(FFMPEG_TERMINATION_SIGNAL);
    }
  });

  return output;
}
