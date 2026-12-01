import { MISSING_DISCORD_TOKEN_ERROR } from './constants/errors.js';
import {
  DEFAULT_LOCAL_MUSIC_DIRECTORY,
  DEFAULT_PIPER_LENGTH_SCALE,
  DEFAULT_PIPER_SENTENCE_SILENCE,
  DEFAULT_PIPER_VOLUME,
  ENV_KEYS,
} from './constants/settings.js';

function parseList(value) {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseNumber(name, fallback) {
  const rawValue = process.env[name];

  if (!rawValue || rawValue.trim() === '') {
    return fallback;
  }

  const parsedValue = Number(rawValue);

  return Number.isFinite(parsedValue) ? parsedValue : fallback;
}

function parseBoolean(name, fallback) {
  const rawValue = process.env[name];

  if (!rawValue || rawValue.trim() === '') {
    return fallback;
  }

  return rawValue.trim().toLowerCase() === 'true';
}

function readConfig() {
  const token = process.env[ENV_KEYS.DISCORD_TOKEN];

  if (!token || token.trim() === '') {
    throw new Error(MISSING_DISCORD_TOKEN_ERROR);
  }

  return {
    token: token.trim(),
    applicationId: process.env[ENV_KEYS.CLIENT_ID] ?? '',
    targetUserIds: parseList(process.env[ENV_KEYS.TARGET_USER_IDS]),
    targetChannelIds: parseList(process.env[ENV_KEYS.TARGET_CHANNEL_IDS]),
    ytDlpPath: process.env[ENV_KEYS.YT_DLP_PATH] ?? 'yt-dlp',
    ytDlpCookiesFile: process.env[ENV_KEYS.YT_DLP_COOKIES_FILE] ?? '',
    ffmpegPath: process.env[ENV_KEYS.FFMPEG_PATH] ?? '',
    dataDirectory: process.env[ENV_KEYS.DATA_DIR] ?? '',
    localMusicEnabled: parseBoolean(process.env[ENV_KEYS.LOCAL_MUSIC_ENABLED], true),
    localMusicPath: process.env[ENV_KEYS.LOCAL_MUSIC_PATH] ?? DEFAULT_LOCAL_MUSIC_DIRECTORY,
    piper: {
      model: process.env[ENV_KEYS.PIPER_MODEL] ?? '',
      volume: parseNumber(ENV_KEYS.PIPER_VOLUME, DEFAULT_PIPER_VOLUME),
      lengthScale: parseNumber(ENV_KEYS.PIPER_LENGTH_SCALE, DEFAULT_PIPER_LENGTH_SCALE),
      sentenceSilence: parseNumber(ENV_KEYS.PIPER_SENTENCE_SILENCE, DEFAULT_PIPER_SENTENCE_SILENCE),
    },
  };
}

let currentConfig = null;

function ensureConfig() {
  if (currentConfig === null) {
    currentConfig = readConfig();
  }

  return currentConfig;
}

const config = {
  get(key) {
    const values = ensureConfig();

    return key === undefined ? values : values[key];
  },
  has(key) {
    return Object.hasOwn(ensureConfig(), key);
  },
  reload() {
    currentConfig = readConfig();

    return currentConfig;
  },
};

export default config;
