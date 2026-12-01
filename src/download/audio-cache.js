import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, stat, unlink, utimes } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pipeline } from 'node:stream/promises';

import { CACHE_AUDIO_EVICTED_DEBUG, CACHE_AUDIO_READ_FAILED_WARNING } from '../constants/errors.js';
import {
  AUDIO_CACHE_DIRECTORY,
  AUDIO_CACHE_ENABLED,
  AUDIO_CACHE_MAX_BYTES,
  AUDIO_CACHE_TTL_MS,
  CACHE_AUDIO_FILE_EXTENSION,
  CACHE_COLLECTION,
  EMPTY_FILE_SIZE,
  SOURCES,
} from '../constants/settings.js';
import { logger } from '../utils/logger.js';
import { toFingerprint } from './cache.js';

// O cache de áudio só é alimentado por arquivos locais, cuja origem é estável no
// disco: streams do yt-dlp expiram e não valem a cópia.
export function isAudioCacheable(song) {
  return AUDIO_CACHE_ENABLED && song?.source === SOURCES.LOCAL && Boolean(song.url);
}

export function getAudioCacheDirectory(dataDirectory) {
  return path.join(dataDirectory, CACHE_COLLECTION, AUDIO_CACHE_DIRECTORY);
}

export function getAudioCachePath(songUrl, dataDirectory) {
  return path.join(
    getAudioCacheDirectory(dataDirectory),
    `${toFingerprint(songUrl)}${CACHE_AUDIO_FILE_EXTENSION}`,
  );
}

function isFresh(stats, now = Date.now()) {
  return now - stats.mtimeMs <= AUDIO_CACHE_TTL_MS;
}

async function safeUnlink(filePath) {
  try {
    await unlink(filePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }
}

async function statOrNull(filePath) {
  try {
    return await stat(filePath);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return null;
    }

    throw error;
  }
}

// Cópia para um temporário promovida só no fim: uma cópia interrompida nunca é
// servida pela próxima faixa.
async function copyIntoCache(sourcePath, cachePath) {
  const tempPath = `${cachePath}.${process.pid}.${Date.now()}.tmp`;
  // `pipeline` só propaga erros do destino: a origem precisa do próprio handler
  // para um arquivo ausente/interrompido fechar o stream de escrita.
  const source = createReadStream(sourcePath);
  const target = createWriteStream(tempPath);

  source.on('error', (error) => {
    target.destroy(error);
  });

  try {
    await pipeline(source, target);
    await rename(tempPath, cachePath);
  } catch (error) {
    await safeUnlink(tempPath);
    throw error;
  }
}

async function listCacheFiles(directory) {
  try {
    const names = await readdir(directory);
    const files = await Promise.all(
      names
        .filter((name) => name.endsWith(CACHE_AUDIO_FILE_EXTENSION))
        .map(async (name) => {
          const filePath = path.join(directory, name);
          const stats = await statOrNull(filePath);

          return stats ? { filePath, size: stats.size, mtimeMs: stats.mtimeMs } : null;
        }),
    );

    return files.filter(Boolean);
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

// Remove arquivos vencidos e, em seguida, os menos usados recentemente até que o
// diretório caiba em `AUDIO_CACHE_MAX_BYTES`.
export async function maintainAudioCache(dataDirectory, { now = Date.now() } = {}) {
  const directory = getAudioCacheDirectory(dataDirectory);
  const files = await listCacheFiles(directory);
  const expired = [];
  let total = EMPTY_FILE_SIZE;

  for (const file of files) {
    if (isFresh({ mtimeMs: file.mtimeMs }, now)) {
      total += file.size;
      continue;
    }

    await safeUnlink(file.filePath);
    expired.push(file.filePath);
    logger.debug({ filePath: file.filePath }, CACHE_AUDIO_EVICTED_DEBUG);
  }

  const oldestFirst = files
    .filter((file) => !expired.includes(file.filePath))
    .sort((left, right) => left.mtimeMs - right.mtimeMs);

  while (total > AUDIO_CACHE_MAX_BYTES && oldestFirst.length > 0) {
    const file = oldestFirst.shift();

    await safeUnlink(file.filePath);
    total -= file.size;
    expired.push(file.filePath);
    logger.debug({ filePath: file.filePath }, CACHE_AUDIO_EVICTED_DEBUG);
  }

  return expired.length;
}

function toSourcePath(url) {
  return url.startsWith('file://') ? fileURLToPath(url) : url;
}

// A reprodução recebe o caminho no mesmo formato da URL original: `file://`
// continua `file://` para que o FFmpeg trate a cópia como entrada local.
function toSourceUrl(originalUrl, cachePath) {
  return originalUrl.startsWith('file://') ? pathToFileURL(cachePath).href : cachePath;
}

async function readCachedAudio(songUrl, dataDirectory, now) {
  const cachePath = getAudioCachePath(songUrl, dataDirectory);
  const stats = await statOrNull(cachePath);

  if (!stats || !isFresh(stats, now)) {
    return null;
  }

  // O toque no arquivo mantém o LRU coerente com "usado recentemente".
  await utimes(cachePath, new Date(now), new Date(now));

  return cachePath;
}

// Devolve a URL de reprodução: a cópia em cache quando existir, caso contrário
// o original depois de atualizar o cache.
export async function resolveCachedAudio(song, sourceUrl, dataDirectory, now = Date.now()) {
  const cached = await readCachedAudio(sourceUrl, dataDirectory, now);

  if (cached) {
    return toSourceUrl(sourceUrl, cached);
  }

  try {
    await mkdir(getAudioCacheDirectory(dataDirectory), { recursive: true });

    const cachePath = getAudioCachePath(sourceUrl, dataDirectory);

    await copyIntoCache(toSourcePath(sourceUrl), cachePath);

    return toSourceUrl(sourceUrl, cachePath);
  } catch (error) {
    logger.warn({ err: error, songId: song.id }, CACHE_AUDIO_READ_FAILED_WARNING);

    return sourceUrl;
  }
}
