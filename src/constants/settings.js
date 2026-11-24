export const DEFAULT_LOG_LEVEL = 'info';

export const DEFAULT_PIPER_VOLUME = 1;
export const DEFAULT_PIPER_LENGTH_SCALE = 1.05;
export const DEFAULT_PIPER_SENTENCE_SILENCE = 0.2;

export const ENV_KEYS = Object.freeze({
  DISCORD_TOKEN: 'DISCORD_TOKEN',
  CLIENT_ID: 'CLIENT_ID',
  LOG_LEVEL: 'LOG_LEVEL',
  TARGET_USER_IDS: 'TARGET_USER_IDS',
  TARGET_CHANNEL_IDS: 'TARGET_CHANNEL_IDS',
  PIPER_MODEL: 'PIPER_MODEL',
  PIPER_VOLUME: 'PIPER_VOLUME',
  PIPER_LENGTH_SCALE: 'PIPER_LENGTH_SCALE',
  PIPER_SENTENCE_SILENCE: 'PIPER_SENTENCE_SILENCE',
});

export const COMMANDS_DIRECTORY = new URL('../commands/', import.meta.url);
export const EVENTS_DIRECTORY = new URL('../events/', import.meta.url);
export const PRETTY_CONFIG_PATH = new URL('../../.pino-prettyrc', import.meta.url);
export const JAVASCRIPT_FILE_EXTENSION = '.js';
