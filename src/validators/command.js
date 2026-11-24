import { INVALID_QUERY_ERROR } from '../constants/errors.js';
import { ERROR_CODES } from '../constants/settings.js';

export class ValidationError extends Error {
  constructor(code, message) {
    super(message);

    this.name = 'ValidationError';
    this.code = code;
  }
}

export function validateQuery(query) {
  if (!query || query.trim() === '') {
    throw new ValidationError(ERROR_CODES.INVALID_QUERY, INVALID_QUERY_ERROR);
  }

  return query.trim();
}
