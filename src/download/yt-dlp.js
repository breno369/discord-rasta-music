import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import config from '../config.js';
import { YT_DLP_EXECUTION_ERROR } from '../constants/errors.js';
import { YT_DLP_MAX_BUFFER_BYTES, YT_DLP_TIMEOUT_MS } from '../constants/settings.js';
import { logger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);

export async function runYtDlp(args) {
  const executable = config.get('ytDlpPath');

  try {
    const { stdout } = await execFileAsync(executable, args, {
      maxBuffer: YT_DLP_MAX_BUFFER_BYTES,
      timeout: YT_DLP_TIMEOUT_MS,
      windowsHide: true,
    });

    return stdout;
  } catch (error) {
    logger.error({ err: error, input: args.at(-1) }, YT_DLP_EXECUTION_ERROR);
    throw new Error(YT_DLP_EXECUTION_ERROR, { cause: error });
  }
}
