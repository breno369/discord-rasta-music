import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { STORAGE_READ_FAILED_ERROR, STORAGE_WRITE_FAILED_ERROR } from '../constants/errors.js';
import { logger } from '../utils/logger.js';

// O volume de dados pode ser trocado por `DATA_DIR` (usado no container).
let DEFAULT_DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'data'));
let dataDirectory = null;
const writeQueues = new Map();

function getDataDirectory() {
  return dataDirectory ?? DEFAULT_DATA_DIR;
}

export function getDataDirectoryPath() {
  return getDataDirectory();
}

function resolveCollectionDirectory(collection) {
  return path.join(getDataDirectory(), collection);
}

function resolveGuildPath(collection, guildId) {
  return path.join(resolveCollectionDirectory(collection), `${guildId}.json`);
}

function getTempPath(filePath) {
  return `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
}

async function ensureCollection(collection) {
  await mkdir(resolveCollectionDirectory(collection), { recursive: true });
}

function withWriteQueue(key, operation) {
  const previous = writeQueues.get(key) ?? Promise.resolve();
  const next = previous.then(operation, operation);
  const settled = next.then(
    () => undefined,
    () => undefined,
  );

  writeQueues.set(key, settled);

  return next.finally(() => {
    if (writeQueues.get(key) === settled) {
      writeQueues.delete(key);
    }
  });
}

export function setDataDirectory(directory) {
  dataDirectory = directory ? path.resolve(directory) : null;
}

// Permite apontar o diretório usado quando nenhum foi definido explicitamente
// (ex.: `DATA_DIR` no container).
export function setDefaultDataDirectory(directory) {
  DEFAULT_DATA_DIR = path.resolve(directory);

  if (!dataDirectory) {
    dataDirectory = DEFAULT_DATA_DIR;
  }
}

export async function listCollectionFiles(collection) {
  try {
    const entries = await readdir(resolveCollectionDirectory(collection), { withFileTypes: true });

    return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [];
    }

    logger.error({ err: error, collection }, STORAGE_READ_FAILED_ERROR);
    throw error;
  }
}

export async function readGuildFile(collection, guildId, fallbackValue) {
  const filePath = resolveGuildPath(collection, guildId);

  try {
    const content = await readFile(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return fallbackValue;
    }

    logger.error({ err: error, collection, guildId, filePath }, STORAGE_READ_FAILED_ERROR);
    throw error;
  }
}

export async function writeGuildFile(collection, guildId, value) {
  const filePath = resolveGuildPath(collection, guildId);
  const tempPath = getTempPath(filePath);

  return withWriteQueue(filePath, async () => {
    try {
      await ensureCollection(collection);
      await writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
      await rename(tempPath, filePath);
      return value;
    } catch (error) {
      await rm(tempPath, { force: true }).catch(() => undefined);
      logger.error({ err: error, collection, guildId, filePath }, STORAGE_WRITE_FAILED_ERROR);
      throw error;
    }
  });
}

export async function deleteGuildFile(collection, guildId) {
  const filePath = resolveGuildPath(collection, guildId);

  return withWriteQueue(filePath, async () => {
    try {
      await rm(filePath, { force: true });
    } catch (error) {
      logger.error({ err: error, collection, guildId, filePath }, STORAGE_WRITE_FAILED_ERROR);
      throw error;
    }
  });
}
