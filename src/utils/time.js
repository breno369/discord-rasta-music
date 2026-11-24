import { SECONDS_PER_MINUTE, TIME_PAD_LENGTH } from '../constants/settings.js';

export function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const remainder = totalSeconds % SECONDS_PER_MINUTE;

  return `${minutes}:${String(remainder).padStart(TIME_PAD_LENGTH, '0')}`;
}
