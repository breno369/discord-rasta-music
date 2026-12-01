import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import config from '../config.js';
import {
  LOCAL_DISABLED_ERROR,
  LOCAL_FILE_ERROR,
  LOCAL_PATH_ERROR,
  UNSUPPORTED_SOURCE_ERROR,
} from '../constants/errors.js';
import { AUDIO_FILE_EXTENSIONS, ERROR_CODES, SOURCES } from '../constants/settings.js';
import { Song } from '../models/song.js';

function createUnsupportedError(message) {
  const error = new Error(message);

  error.code = ERROR_CODES.UNSUPPORTED_SOURCE;

  return error;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSupportedExtension(value) {
  return AUDIO_FILE_EXTENSIONS.includes(path.extname(value).toLowerCase());
}

function toFilePath(value) {
  return value.startsWith('file://') ? fileURLToPath(value) : value;
}

function isInsideDirectory(candidate, root) {
  const relative = path.relative(root, candidate);

  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

async function assertReadableFile(filePath) {
  try {
    const info = await stat(filePath);

    if (!info.isFile()) {
      throw new Error(LOCAL_FILE_ERROR);
    }
  } catch (error) {
    throw new Error(LOCAL_FILE_ERROR, { cause: error });
  }
}

function createSong({ id, title, url, requestedBy }) {
  return new Song({
    id,
    title,
    author: '',
    duration: 0,
    url,
    thumbnail: '',
    source: SOURCES.LOCAL,
    requestedBy,
  });
}

async function resolveDirectAudio(value, requestedBy) {
  const url = new URL(value);

  if (!isSupportedExtension(url.pathname)) {
    throw createUnsupportedError(UNSUPPORTED_SOURCE_ERROR);
  }

  return createSong({
    id: value,
    title: decodeURIComponent(path.basename(url.pathname)),
    url: value,
    requestedBy,
  });
}

async function resolveLocalFile(value, requestedBy) {
  const filePath = toFilePath(value);

  if (!isSupportedExtension(filePath)) {
    throw createUnsupportedError(UNSUPPORTED_SOURCE_ERROR);
  }

  const root = path.resolve(config.get('localMusicPath'));
  const candidate = path.resolve(root, filePath);

  if (!isInsideDirectory(candidate, root)) {
    throw new Error(LOCAL_PATH_ERROR);
  }

  await assertReadableFile(candidate);

  return createSong({
    id: candidate,
    title: path.basename(candidate, path.extname(candidate)),
    url: candidate,
    requestedBy,
  });
}

export async function getMetadata(value, requestedBy = null) {
  if (!config.get('localMusicEnabled')) {
    throw createUnsupportedError(LOCAL_DISABLED_ERROR);
  }

  return isHttpUrl(value)
    ? resolveDirectAudio(value, requestedBy)
    : resolveLocalFile(value, requestedBy);
}

export function search(value, requestedBy = null) {
  return getMetadata(value, requestedBy);
}
