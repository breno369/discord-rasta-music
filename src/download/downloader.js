import {
  AUDIO_CACHE_MAINTAIN_FAILED_WARNING,
  STREAM_CANDIDATE_FAILED_WARNING,
  STREAM_CANDIDATES_EXHAUSTED_ERROR,
} from '../constants/errors.js';
import { SOURCES } from '../constants/settings.js';
import { getDataDirectoryPath } from '../storage/database.js';
import { logger } from '../utils/logger.js';
import { isAudioCacheable, maintainAudioCache, resolveCachedAudio } from './audio-cache.js';
import { createYtDlpAudioStream } from './yt-dlp.js';

function getCandidateUrls(song) {
  const preferred = song.source === SOURCES.LOCAL ? [] : [song.url, ...(song.fallbackUrls ?? [])];

  return [...new Set(preferred.filter(Boolean))];
}

// O áudio já é um pipe: a falha aparece no primeiro erro do stream, antes de
// qualquer dado. Assim a tentativa pode ser refeita com a URL seguinte.
function openStream(url) {
  const stream = createYtDlpAudioStream(url);

  return new Promise((resolveStream, rejectStream) => {
    let settled = false;

    function cleanup() {
      stream.off('data', onData);
      stream.off('error', onError);
      stream.off('end', onEnd);
      stream.off('close', onClose);
    }

    function onError(error) {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      rejectStream(error);
    }

    function onEnd() {
      onError(new Error(STREAM_CANDIDATES_EXHAUSTED_ERROR));
    }

    function onClose() {
      if (!settled) {
        onError(new Error(STREAM_CANDIDATES_EXHAUSTED_ERROR));
      }
    }

    function onData(chunk) {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      stream.pause();
      stream.unshift(chunk);
      resolveStream(stream);
    }

    stream.once('error', onError);
    stream.once('end', onEnd);
    stream.once('close', onClose);
    stream.on('data', onData);
  });
}

async function openWithFallback(song) {
  const urls = getCandidateUrls(song);
  let lastError = null;

  for (const url of urls) {
    try {
      return await openStream(url);
    } catch (error) {
      lastError = error;
      logger.warn({ err: error, url, title: song.title }, STREAM_CANDIDATE_FAILED_WARNING);
    }
  }

  throw lastError ?? new Error(STREAM_CANDIDATES_EXHAUSTED_ERROR);
}

// Arquivos locais passam pelo cache de áudio em disco: a primeira reprodução
// copia o arquivo e as seguintes leem a cópia, mantida por TTL e tamanho máximo.
async function resolveLocal(song) {
  if (!isAudioCacheable(song)) {
    return song.url;
  }

  const dataDirectory = getDataDirectoryPath();

  try {
    await maintainAudioCache(dataDirectory);
  } catch (error) {
    logger.warn({ err: error, songId: song.id }, AUDIO_CACHE_MAINTAIN_FAILED_WARNING);
  }

  return resolveCachedAudio(song, song.url, dataDirectory);
}

export async function resolve(song) {
  if (song.source === SOURCES.LOCAL) {
    return resolveLocal(song);
  }

  return openWithFallback(song);
}

export async function preload(song) {
  return resolve(song);
}

// As URLs resolvidas pelo yt-dlp são curtas e vinculadas ao acesso (reutilizá-las
// falhava com 403); nada de stream fica guardado para ser limpo aqui.
export function clearCache() {
  return true;
}
