import { MAX_VOLUME, MIN_VOLUME } from '../constants/settings.js';

export function clampVolume(volume) {
  return Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, Math.floor(volume)));
}

export function toScalarVolume(volume) {
  return clampVolume(volume) / MAX_VOLUME;
}
