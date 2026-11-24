import { fileURLToPath } from 'node:url';

import pino from 'pino';

import { DEFAULT_LOG_LEVEL, ENV_KEYS, PRETTY_CONFIG_PATH } from '../constants/settings.js';

const logger = pino({
  level: process.env[ENV_KEYS.LOG_LEVEL] ?? DEFAULT_LOG_LEVEL,
  transport: {
    target: 'pino-pretty',
    options: {
      config: fileURLToPath(PRETTY_CONFIG_PATH),
    },
  },
});

export { logger };
