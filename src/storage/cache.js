import { createHash } from 'node:crypto';

import { CACHE_READ_FAILED_WARNING, CACHE_WRITE_FAILED_WARNING } from '../constants/errors.js';
import { CACHE_COLLECTION, JSON_FILE_EXTENSION } from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import {
  clearTimedEntries,
  isExpired,
  pruneExpiredEntries,
  sortByLastUsed,
} from './cache-policy.js';
import { listCollectionFiles, readGuildFile, writeGuildFile } from './database.js';

const EMPTY_STORE = Object.freeze({ entries: {} });

function normalizeStore(value) {
  if (!value || typeof value !== 'object' || typeof value.entries !== 'object') {
    return { entries: {} };
  }

  return { entries: { ...value.entries } };
}

function getEntry(store, key) {
  return Object.hasOwn(store.entries, key) ? store.entries[key] : null;
}

// A chave é livre (termo de busca, URL); o nome do arquivo é derivado dela para
// nunca sair de `data/cache/` nem expor o termo no sistema de arquivos.
export function toCacheFile(key) {
  return createHash('sha256').update(String(key)).digest('hex');
}

// Lê um registro do cache e descarta silenciosamente qualquer erro de leitura:
// o cache nunca pode impedir a operação que ele acelera.
async function readStore(key) {
  try {
    return normalizeStore(await readGuildFile(CACHE_COLLECTION, key, null));
  } catch (error) {
    logger.warn({ err: error, key }, CACHE_READ_FAILED_WARNING);
    return EMPTY_STORE;
  }
}

async function writeStore(key, store) {
  try {
    await writeGuildFile(CACHE_COLLECTION, key, store);
    return true;
  } catch (error) {
    logger.warn({ err: error, key }, CACHE_WRITE_FAILED_WARNING);
    return false;
  }
}

export async function get(key) {
  const fileKey = toCacheFile(key);
  const store = await readStore(fileKey);
  const entry = getEntry(store, key);

  if (!entry) {
    return null;
  }

  if (isExpired(entry)) {
    delete store.entries[key];
    await writeStore(fileKey, store);
    return null;
  }

  return entry.value ?? null;
}

export async function set(key, value, { ttl } = {}) {
  const fileKey = toCacheFile(key);
  const store = await readStore(fileKey);
  const now = Date.now();

  store.entries[key] = {
    value,
    createdAt: now,
    expiresAt: ttl ? now + ttl : null,
    lastUsedAt: now,
  };

  await writeStore(fileKey, store);

  return value;
}

export async function remove(key) {
  const fileKey = toCacheFile(key);
  const store = await readStore(fileKey);

  if (!Object.hasOwn(store.entries, key)) {
    return false;
  }

  delete store.entries[key];
  await writeStore(fileKey, store);

  return true;
}

export async function clear(key) {
  return writeStore(toCacheFile(key), { entries: {} });
}

// Leitura de um registro com TTL embutido (`{ value, expiresAt }`): entradas
// vencidas são removidas e o valor devolvido é `null`.
export async function readExpiring(key) {
  const entry = await get(key);

  if (!entry) {
    return null;
  }

  if (isExpired(entry)) {
    await remove(key);

    return null;
  }

  return entry.value;
}

export async function writeExpiring(key, value, { ttl }) {
  return set(key, { value, expiresAt: Date.now() + ttl }, { ttl });
}

export async function loadExpiringEntries(fileKey, now = Date.now()) {
  const store = await readStore(fileKey);

  return clearTimedEntries(store.entries, now);
}

export async function prune(fileKey, now = Date.now()) {
  const store = await readStore(fileKey);

  store.entries = pruneExpiredEntries(store.entries, now);
  await writeStore(fileKey, store);

  return Object.keys(store.entries).length;
}

export async function listEntries(key) {
  const store = await readStore(toCacheFile(key));

  return sortByLastUsed(store.entries);
}

// Os arquivos são nomeados pelo hash da chave; a leitura usa o próprio nome como
// identificador do registro.
export async function allKeys() {
  const files = await listCollectionFiles(CACHE_COLLECTION);
  const keys = await Promise.all(
    files
      .filter((file) => file.endsWith(JSON_FILE_EXTENSION))
      .map(async (file) =>
        Object.keys((await readStore(file.slice(0, -JSON_FILE_EXTENSION.length))).entries),
      ),
  );

  return keys.flat();
}
