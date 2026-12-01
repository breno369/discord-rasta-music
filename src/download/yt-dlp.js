import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { PassThrough } from 'node:stream';

import config from '../config.js';
import {
  YT_DLP_BUFFER_ERROR,
  YT_DLP_EXECUTION_ERROR,
  YT_DLP_TIMEOUT_ERROR,
} from '../constants/errors.js';
import {
  PROCESS_TERMINATION_SIGNAL,
  SOURCE_HOSTNAMES,
  YT_DLP_BASE_ARGS,
  YT_DLP_COOKIES_ARG,
  YT_DLP_JSON_MAX_BUFFER_BYTES,
  YT_DLP_MAX_BUFFER_BYTES,
  YT_DLP_STREAM_ARGS,
  YT_DLP_STREAM_FORMATS,
  YT_DLP_SUCCESS_EXIT_CODE,
  YT_DLP_TIMEOUT_MS,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';

function buildBaseArgs() {
  const cookiesFile = config.get('ytDlpCookiesFile');
  const args = [...YT_DLP_BASE_ARGS];

  if (cookiesFile && existsSync(cookiesFile)) {
    args.push(YT_DLP_COOKIES_ARG, cookiesFile);
  }

  return args;
}

function getStreamFormat(videoUrl) {
  try {
    const { hostname } = new URL(videoUrl);
    const host = hostname.toLowerCase();

    if (SOURCE_HOSTNAMES.YOUTUBE.includes(host)) {
      return YT_DLP_STREAM_FORMATS.YOUTUBE;
    }

    if (SOURCE_HOSTNAMES.SOUNDCLOUD.includes(host)) {
      return YT_DLP_STREAM_FORMATS.SOUNDCLOUD;
    }
  } catch {
    // fall through to default
  }

  return YT_DLP_STREAM_FORMATS.DEFAULT;
}

function buildStreamArgs(videoUrl) {
  return [...YT_DLP_STREAM_ARGS, '-f', getStreamFormat(videoUrl)];
}

function createTextCollector(stream, maxLength) {
  let value = '';
  let overflow = false;

  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    if (overflow || value.length + chunk.length > maxLength) {
      overflow = true;
      return;
    }

    value += chunk;
  });

  return {
    get: () => value,
    hasOverflow: () => overflow,
  };
}

function createOutputCollector(child, maxBufferBytes = YT_DLP_JSON_MAX_BUFFER_BYTES) {
  const stdout = createTextCollector(child.stdout, maxBufferBytes);
  const stderr = createTextCollector(child.stderr, YT_DLP_MAX_BUFFER_BYTES);

  return {
    getStdout: stdout.get,
    getStderr: stderr.get,
    hasOverflow: () => stdout.hasOverflow() || stderr.hasOverflow(),
  };
}

export function runYtDlp(args) {
  const executable = config.get('ytDlpPath');
  const commandArgs = [...buildBaseArgs(), ...args];
  const input = args.at(-1);

  return new Promise((resolve, reject) => {
    const child = spawn(executable, commandArgs, { windowsHide: true });
    const output = createOutputCollector(child);
    let timedOut = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, YT_DLP_TIMEOUT_MS);

    function rejectWith(message, context, cause) {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      const error = new Error(message, cause ? { cause } : undefined);
      logger.error({ err: error, input, ...context }, message);
      reject(new Error(YT_DLP_EXECUTION_ERROR, { cause: error }));
    }

    child.on('error', (error) => {
      rejectWith(YT_DLP_EXECUTION_ERROR, {}, error);
    });

    child.on('close', (code) => {
      clearTimeout(timer);

      if (code === YT_DLP_SUCCESS_EXIT_CODE && !output.hasOverflow() && !settled) {
        settled = true;
        if (output.getStderr()) {
          logger.debug({ input, stderr: output.getStderr() }, 'yt-dlp reported warnings.');
        }
        resolve(output.getStdout());
        return;
      }

      if (output.hasOverflow()) {
        rejectWith(YT_DLP_BUFFER_ERROR, { code });
        return;
      }

      if (timedOut) {
        rejectWith(YT_DLP_TIMEOUT_ERROR, { code });
        return;
      }

      const cause = new Error(`${YT_DLP_EXECUTION_ERROR} Exit code: ${code}.`);
      rejectWith(YT_DLP_EXECUTION_ERROR, { code, stderr: output.getStderr() }, cause);
    });
  });
}

export function createYtDlpAudioStream(videoUrl) {
  const executable = config.get('ytDlpPath');
  const streamArgs = buildStreamArgs(videoUrl);
  const commandArgs = [...buildBaseArgs(), ...streamArgs, videoUrl];
  const child = spawn(executable, commandArgs, { windowsHide: true });
  const stderr = createTextCollector(child.stderr, YT_DLP_MAX_BUFFER_BYTES);
  const output = new PassThrough();
  let startTimer = null;
  let settled = false;
  let outputClosed = false;

  logger.debug({ input: videoUrl, executable, args: commandArgs }, 'Spawning yt-dlp stream.');

  function terminate() {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill(PROCESS_TERMINATION_SIGNAL);
    }
  }

  function fail(message, context = {}, cause = null) {
    if (settled) {
      return;
    }

    settled = true;
    clearTimeout(startTimer);
    startTimer = null;
    terminate();

    const error = new Error(message, cause ? { cause } : undefined);
    logger.error({ err: cause ?? error, input: videoUrl, ...context }, message);
    output.destroy(error);
  }

  function clearStartTimer() {
    clearTimeout(startTimer);
    startTimer = null;
  }

  startTimer = setTimeout(() => {
    fail(YT_DLP_TIMEOUT_ERROR, { stderr: stderr.get() }, new Error(YT_DLP_TIMEOUT_ERROR));
  }, YT_DLP_TIMEOUT_MS);

  child.stdout.on('data', clearStartTimer);
  child.stdout.on('error', (error) => {
    fail(YT_DLP_EXECUTION_ERROR, {}, error);
  });
  child.stdout.pipe(output, { end: false });

  child.on('error', (error) => {
    fail(YT_DLP_EXECUTION_ERROR, {}, error);
  });

  // Encerrar o consumidor (Player destruído, faixa pulada) encerra o processo
  // yt-dlp mesmo que o destino final já tenha sido desconectado.
  output.on('close', () => {
    outputClosed = true;
    clearStartTimer();
    terminate();
  });

  child.on('close', (code, signal) => {
    clearStartTimer();

    if (settled) {
      return;
    }

    if (signal === PROCESS_TERMINATION_SIGNAL && outputClosed) {
      settled = true;
      logger.debug({ input: videoUrl }, 'yt-dlp stream stopped by consumer.');
      return;
    }

    if (code === YT_DLP_SUCCESS_EXIT_CODE && signal === null) {
      settled = true;
      if (stderr.get()) {
        logger.debug({ input: videoUrl, stderr: stderr.get() }, 'yt-dlp reported warnings.');
      }
      output.end();
      return;
    }

    const cause = new Error(`${YT_DLP_EXECUTION_ERROR} Exit code: ${code}. Signal: ${signal}.`);
    fail(cause.message, { code, signal, stderr: stderr.get() }, cause);
  });

  return output;
}
