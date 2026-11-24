import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';
import {
  AUDIO_FILE_EXTENSIONS,
  ERROR_CODES,
  SOURCE_HOSTNAMES,
  SOURCES,
} from '../constants/settings.js';
import { validateQuery, ValidationError } from './command.js';

function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function matchesHostname(hostname, hosts) {
  return hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

function detectSource(url) {
  const entries = Object.entries(SOURCE_HOSTNAMES);
  const match = entries.find(([, hosts]) => matchesHostname(url.hostname, hosts));

  return match ? SOURCES[match[0]] : null;
}

function isDirectAudioUrl(url) {
  const pathname = url.pathname.toLowerCase();

  return AUDIO_FILE_EXTENSIONS.some((extension) => pathname.endsWith(extension));
}

export function validatePlayInput(query) {
  const value = validateQuery(query);
  const url = parseUrl(value);

  if (!url) {
    return {
      type: 'search',
      value,
      source: SOURCES.YOUTUBE,
    };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ValidationError(ERROR_CODES.UNSUPPORTED_SOURCE, UNSUPPORTED_SOURCE_ERROR);
  }

  const source = detectSource(url);

  if (source === SOURCES.SPOTIFY) {
    throw new ValidationError(ERROR_CODES.UNSUPPORTED_SOURCE, UNSUPPORTED_SOURCE_ERROR);
  }

  if (source) {
    return {
      type: 'url',
      value,
      source,
    };
  }

  if (isDirectAudioUrl(url)) {
    return {
      type: 'url',
      value,
      source: SOURCES.LOCAL,
    };
  }

  throw new ValidationError(ERROR_CODES.UNSUPPORTED_SOURCE, UNSUPPORTED_SOURCE_ERROR);
}
