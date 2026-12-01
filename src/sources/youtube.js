import { SOURCE_RESOLUTION_ERROR, YOUTUBE_CANDIDATE_SKIPPED_WARNING } from '../constants/errors.js';
import {
  SEARCH_PREFIXES,
  SOURCES,
  YOUTUBE_BLOCKED_AVAILABILITIES,
  YOUTUBE_SEARCH_RESULT_LIMIT,
} from '../constants/settings.js';
import { fetchMetadataEntry, fetchPlaylist, fetchSearchResults } from '../download/metadata.js';
import { logger } from '../utils/logger.js';

function isPlayableCandidate(data) {
  const availability = String(data.availability ?? '').toLowerCase();
  const ageLimit = Number(data.age_limit);

  return (
    !(Number.isFinite(ageLimit) && ageLimit > 0) &&
    !YOUTUBE_BLOCKED_AVAILABILITIES.includes(availability)
  );
}

export function searchMany(query, requestedBy = null) {
  return fetchSearchResults(query, {
    source: SOURCES.YOUTUBE,
    searchPrefix: SEARCH_PREFIXES.YOUTUBE,
    limit: YOUTUBE_SEARCH_RESULT_LIMIT,
    requestedBy,
  });
}

export async function search(query, requestedBy = null) {
  const candidates = await searchMany(query, requestedBy);

  for (const candidate of candidates) {
    try {
      const { data, song } = await fetchMetadataEntry(candidate.url, {
        source: SOURCES.YOUTUBE,
        requestedBy,
      });

      if (isPlayableCandidate(data)) {
        return song;
      }

      logger.warn(
        {
          id: candidate.id,
          availability: data.availability,
          ageLimit: data.age_limit,
        },
        YOUTUBE_CANDIDATE_SKIPPED_WARNING,
      );
    } catch (error) {
      logger.warn({ err: error, id: candidate.id }, YOUTUBE_CANDIDATE_SKIPPED_WARNING);
    }
  }

  throw new Error(SOURCE_RESOLUTION_ERROR);
}

export async function getMetadata(url, requestedBy = null) {
  const { song } = await fetchMetadataEntry(url, { source: SOURCES.YOUTUBE, requestedBy });

  return song;
}

export function searchPlaylist(url, requestedBy = null) {
  return fetchPlaylist(url, { source: SOURCES.YOUTUBE, requestedBy });
}
