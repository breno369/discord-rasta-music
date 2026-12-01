import https from 'node:https';

import {
  SOURCE_RESOLUTION_ERROR,
  YOUTUBE_CANDIDATE_SKIPPED_WARNING,
  YOUTUBE_URL_ORDER_WARNING,
} from '../constants/errors.js';
import {
  SEARCH_PREFIXES,
  SEARCH_RESULTS_LIMIT,
  SOURCES,
  YOUTUBE_BLOCKED_AVAILABILITIES,
  YOUTUBE_RESULTS_HEADERS,
  YOUTUBE_RESULTS_TIMEOUT_MS,
  YOUTUBE_RESULTS_URL,
  YOUTUBE_WATCH_URL,
} from '../constants/settings.js';
import { fetchMetadataEntry, fetchPlaylist, fetchSearchResults } from '../download/metadata.js';
import { Song } from '../models/song.js';
import { logger } from '../utils/logger.js';

function isPlayableCandidate(data) {
  const availability = String(data.availability ?? '').toLowerCase();
  const ageLimit = Number(data.age_limit);

  return (
    !(Number.isFinite(ageLimit) && ageLimit > 0) &&
    !YOUTUBE_BLOCKED_AVAILABILITIES.includes(availability)
  );
}

function toWatchUrl(value) {
  try {
    const url = new URL(value);

    return url.hostname === 'youtu.be'
      ? `${YOUTUBE_WATCH_URL}${url.pathname.slice(1)}`
      : `${YOUTUBE_WATCH_URL}${url.searchParams.get('v') ?? ''}`;
  } catch {
    return null;
  }
}

// O --flat-playlist pode devolver `url`/`id` soltos; toda URL de vídeo é
// normalizada para o formato canônico de watch.
export function normalizeWatchUrl(value) {
  const raw = String(value ?? '').trim();

  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
    return `${YOUTUBE_WATCH_URL}${raw}`;
  }

  return /youtu\.?be/.test(raw) ? (toWatchUrl(raw) ?? raw) : raw;
}

function walkVideoIds(node, ids) {
  if (!node || typeof node !== 'object') {
    return;
  }

  if (Array.isArray(node)) {
    node.forEach((item) => walkVideoIds(item, ids));
    return;
  }

  if (node.videoRenderer?.videoId) {
    ids.push(node.videoRenderer.videoId);
  }

  Object.values(node).forEach((item) => walkVideoIds(item, ids));
}

function extractVideoIds(html) {
  const marker = 'var ytInitialData = ';
  const start = html.indexOf(marker);

  if (start < 0) {
    return [];
  }

  const end = html.indexOf('</script>', start);
  const data = JSON.parse(html.slice(start + marker.length, end).replace(/;\s*$/, ''));
  const ids = [];

  walkVideoIds(data, ids);

  return ids.filter((id, index) => ids.indexOf(id) === index);
}

function readBody(response) {
  return new Promise((resolve, reject) => {
    let body = '';

    response.setEncoding('utf8');
    response.on('data', (chunk) => {
      body += chunk;
    });
    response.on('end', () => resolve(body));
    response.on('error', reject);
  });
}

function fetchOfficialResults(query) {
  return new Promise((resolve) => {
    const url = `${YOUTUBE_RESULTS_URL}?search_query=${encodeURIComponent(query)}`;
    const request = https.get(
      url,
      { headers: YOUTUBE_RESULTS_HEADERS, timeout: YOUTUBE_RESULTS_TIMEOUT_MS },
      (response) => {
        readBody(response)
          .then((body) => resolve({ status: response.statusCode, body }))
          .catch((error) => resolve({ status: response.statusCode, body: '', error }));
      },
    );

    request.on('error', (error) => resolve({ body: '', error }));
    request.on('timeout', () => request.destroy(Object.assign(new Error(), { code: 'ETIMEDOUT' })));
  });
}

async function getOfficialIds(query) {
  const { status, body, error } = await fetchOfficialResults(query);

  if (error || status !== 200) {
    logger.warn({ err: error, status }, YOUTUBE_URL_ORDER_WARNING);
    return [];
  }

  return extractVideoIds(body);
}

// O yt-dlp com --flat-playlist devolve os candidatos em ordem diferente da
// busca oficial; os ids do site são usados para colocar os primeiros na frente.
function orderByOfficialIds(candidates, officialIds) {
  const rank = (candidate) => {
    const index = officialIds.indexOf(candidate.id);

    return index < 0 ? officialIds.length : index;
  };

  return [...candidates].sort((left, right) => rank(left) - rank(right));
}

async function getCandidates(query, requestedBy, limit) {
  const [candidates, officialIds] = await Promise.all([
    fetchSearchResults(query, {
      source: SOURCES.YOUTUBE,
      searchPrefix: SEARCH_PREFIXES.YOUTUBE,
      limit,
      requestedBy,
    }),
    getOfficialIds(query),
  ]);

  return orderByOfficialIds(candidates, officialIds);
}

async function loadPlayableCandidate(candidate, requestedBy) {
  const { data, song } = await fetchMetadataEntry(normalizeWatchUrl(candidate.url), {
    source: SOURCES.YOUTUBE,
    requestedBy,
  });

  if (isPlayableCandidate(data)) {
    return new Song({ ...song, url: normalizeWatchUrl(song.url) });
  }

  logger.warn(
    { id: candidate.id, availability: data.availability, ageLimit: data.age_limit },
    YOUTUBE_CANDIDATE_SKIPPED_WARNING,
  );

  return null;
}

export async function searchMany(query, requestedBy = null, limit = SEARCH_RESULTS_LIMIT) {
  return getCandidates(query, requestedBy, limit);
}

const TITLE_NORMALIZE_PATTERN = /[^a-z0-9]+/g;

function normalizeTitle(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(TITLE_NORMALIZE_PATTERN, ' ')
    .trim();
}

// Autoplay: a primeira recomendação cujo título não casa com nenhum título
// recente da sessão; um título vazio nunca é recomendado.
export function pickRecommendation(candidates, recentTitles = []) {
  const excluded = recentTitles.map(normalizeTitle).filter((title) => title !== '');

  return (
    candidates.find((candidate) => {
      const title = normalizeTitle(candidate?.title);

      return title !== '' && !excluded.some((recent) => recent.includes(title));
    }) ?? null
  );
}

export async function search(query, requestedBy = null) {
  const candidates = await getCandidates(query, requestedBy, SEARCH_RESULTS_LIMIT);

  for (const candidate of candidates) {
    try {
      const song = await loadPlayableCandidate(candidate, requestedBy);

      if (song) {
        return song;
      }
    } catch (error) {
      logger.warn({ err: error, id: candidate.id }, YOUTUBE_CANDIDATE_SKIPPED_WARNING);
    }
  }

  throw new Error(SOURCE_RESOLUTION_ERROR);
}

async function loadCandidateDocument(candidate) {
  try {
    const { data, song } = await fetchMetadataEntry(normalizeWatchUrl(candidate.url), {
      source: SOURCES.YOUTUBE,
    });

    return isPlayableCandidate(data) ? { data, song } : null;
  } catch (error) {
    logger.warn({ err: error, id: candidate.id }, YOUTUBE_CANDIDATE_SKIPPED_WARNING);

    return null;
  }
}

function toSearchRecord(document, alternateUrls) {
  const url = normalizeWatchUrl(document.song.url);

  return {
    song: new Song({
      ...document.song,
      url,
      fallbackUrls: [url, ...alternateUrls].filter(Boolean),
    }),
    video: {
      id: document.song.id,
      title: document.song.title,
      author: document.song.author,
      url,
      thumbnail: document.song.thumbnail,
    },
  };
}

// Cada resultado carrega a Song (página de resultados) e o vídeo encontrado.
// As URLs seguintes ficam como fallback para cobrir o caso de o primeiro vídeo
// falhar apenas no download; o SoundCloud entra por último, no serviço.
async function buildSearchRecord(candidate, fallbackUrls) {
  const document = await loadCandidateDocument(candidate);

  return document ? toSearchRecord(document, fallbackUrls) : null;
}

export async function searchRecords(query, requestedBy = null, limit = SEARCH_RESULTS_LIMIT) {
  const candidates = await getCandidates(query, requestedBy, limit);
  const records = await Promise.all(
    candidates.map((candidate, index) =>
      buildSearchRecord(
        candidate,
        candidates
          .filter((_, other) => other !== index)
          .map((entry) => normalizeWatchUrl(entry.url)),
      ),
    ),
  );

  return records.filter(Boolean);
}

export async function getMetadata(value, requestedBy = null) {
  const { song } = await fetchMetadataEntry(normalizeWatchUrl(value), {
    source: SOURCES.YOUTUBE,
    requestedBy,
  });

  return new Song({ ...song, url: normalizeWatchUrl(song.url) });
}

export function searchPlaylist(url, requestedBy = null) {
  return fetchPlaylist(url, { source: SOURCES.YOUTUBE, requestedBy });
}
