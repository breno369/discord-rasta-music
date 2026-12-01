import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';
import { ERROR_CODES } from '../constants/settings.js';
import { validateQuery, ValidationError } from './command.js';

const SUPPORTED_PROTOCOLS = Object.freeze(['http:', 'https:', 'file:']);

function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function validatePlayInput(query) {
  const value = validateQuery(query);
  const url = parseUrl(value);

  if (url && !SUPPORTED_PROTOCOLS.includes(url.protocol)) {
    throw new ValidationError(ERROR_CODES.UNSUPPORTED_SOURCE, UNSUPPORTED_SOURCE_ERROR);
  }

  return value;
}
