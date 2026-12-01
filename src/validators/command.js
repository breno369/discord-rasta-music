import {
  INVALID_AUDIO_FILTER_ERROR,
  INVALID_LOOP_MODE_ERROR,
  INVALID_QUERY_ERROR,
  INVALID_QUEUE_POSITION_ERROR,
  INVALID_SLEEP_TIMER_ERROR,
  INVALID_VOLUME_ERROR,
  INSUFFICIENT_UPCOMING_ERROR,
} from '../constants/errors.js';
import {
  AUDIO_FILTER_PRESETS,
  ERROR_CODES,
  LOOP_MODES,
  MAX_VOLUME,
  MIN_QUEUE_POSITION,
  MIN_VOLUME,
  SLEEP_TIMER_OFF_MINUTES,
  MAX_SLEEP_TIMER_MINUTES,
} from '../constants/settings.js';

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

export function validateQueuePosition(position, upcomingCount) {
  if (!Number.isInteger(position) || position < MIN_QUEUE_POSITION || position > upcomingCount) {
    throw new ValidationError(ERROR_CODES.INVALID_QUEUE_POSITION, INVALID_QUEUE_POSITION_ERROR);
  }

  return position;
}

export function validateUpcomingCount(count, minimum) {
  if (count < minimum) {
    throw new ValidationError(ERROR_CODES.INSUFFICIENT_UPCOMING, INSUFFICIENT_UPCOMING_ERROR);
  }

  return count;
}

export function validateLoopMode(mode) {
  if (!Object.values(LOOP_MODES).includes(mode)) {
    throw new ValidationError(ERROR_CODES.INVALID_LOOP_MODE, INVALID_LOOP_MODE_ERROR);
  }

  return mode;
}

export function validateVolumeLevel(level) {
  if (!Number.isInteger(level) || level < MIN_VOLUME || level > MAX_VOLUME) {
    throw new ValidationError(ERROR_CODES.INVALID_VOLUME, INVALID_VOLUME_ERROR);
  }

  return level;
}

export function validateAudioFilter(filter) {
  if (!Object.hasOwn(AUDIO_FILTER_PRESETS, filter)) {
    throw new ValidationError(ERROR_CODES.INVALID_AUDIO_FILTER, INVALID_AUDIO_FILTER_ERROR);
  }

  return filter;
}

// `0` cancela o `/sleeptimer`; `1`–`480` minutos agendam o término.
export function validateSleepTimer(minutes) {
  const isValid =
    Number.isInteger(minutes) &&
    (minutes === SLEEP_TIMER_OFF_MINUTES || (minutes >= 1 && minutes <= MAX_SLEEP_TIMER_MINUTES));

  if (!isValid) {
    throw new ValidationError(ERROR_CODES.INVALID_SLEEP_TIMER, INVALID_SLEEP_TIMER_ERROR);
  }

  return minutes;
}
