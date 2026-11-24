import { spawn } from 'node:child_process';

import config from '../config.js';
import {
  YT_DLP_BUFFER_ERROR,
  YT_DLP_EXECUTION_ERROR,
  YT_DLP_TIMEOUT_ERROR,
} from '../constants/errors.js';
import {
  YT_DLP_BASE_ARGS,
  YT_DLP_MAX_BUFFER_BYTES,
  YT_DLP_SUCCESS_EXIT_CODE,
  YT_DLP_TIMEOUT_MS,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';

function createOutputCollector(child) {
  let stdout = '';
  let stderr = '';
  let overflow = false;

  function collect(stream, append) {
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      const size = stdout.length + stderr.length + chunk.length;

      if (overflow || size > YT_DLP_MAX_BUFFER_BYTES) {
        overflow = true;
        return;
      }

      append(chunk);
    });
  }

  collect(child.stdout, (chunk) => {
    stdout += chunk;
  });
  collect(child.stderr, (chunk) => {
    stderr += chunk;
  });

  return {
    getStdout: () => stdout,
    getStderr: () => stderr,
    hasOverflow: () => overflow,
  };
}

export function runYtDlp(args) {
  const executable = config.get('ytDlpPath');
  const commandArgs = [...YT_DLP_BASE_ARGS, ...args];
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
