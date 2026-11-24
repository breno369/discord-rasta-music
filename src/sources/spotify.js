import { UNSUPPORTED_SOURCE_ERROR } from '../constants/errors.js';

export function search() {
  throw new Error(UNSUPPORTED_SOURCE_ERROR);
}

export function getMetadata() {
  throw new Error(UNSUPPORTED_SOURCE_ERROR);
}
