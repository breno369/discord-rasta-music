import {
  PROGRESS_BAR_FILLED,
  PROGRESS_BAR_LENGTH,
  PROGRESS_BAR_MARKER,
  PROGRESS_BAR_TRACK,
  SECONDS_PER_HOUR,
  SECONDS_PER_MINUTE,
  SEEK_TIME_MAX_PARTS,
  SEEK_TIME_PART_SEPARATOR,
  TIME_PAD_LENGTH,
} from '../constants/settings.js';

const SEEK_TIME_PART_PATTERN = /^\d+$/;

export function formatDuration(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const remainder = totalSeconds % SECONDS_PER_MINUTE;

  return `${minutes}:${String(remainder).padStart(TIME_PAD_LENGTH, '0')}`;
}

export function roundSeconds(seconds, decimalPlaces = 0) {
  const factor = 10 ** decimalPlaces;

  return Math.round(seconds * factor) / factor;
}

// Cada parte depois da primeira vale 60: "90" são segundos, "1:30" um minuto e
// trinta segundos, "01:00:15" uma hora, zero minutos e quinze segundos.
function parseSeekParts(parts) {
  const values = parts.map((part) => (SEEK_TIME_PART_PATTERN.test(part) ? Number(part) : NaN));

  if (values.some((value) => Number.isNaN(value))) {
    return null;
  }

  // Da direita para a esquerda: a última parte é sempre segundos e a seguinte
  // vale 60 vezes mais ("1:30" → 1 minuto e 30 segundos).
  const seconds = values.reduceRight(
    (total, value, index) => total + value * SECONDS_PER_MINUTE ** (values.length - 1 - index),
    0,
  );

  return Number.isFinite(seconds) ? seconds : null;
}

// Aceita `mm:ss`, `hh:mm:ss` e segundos puros; devolve `null` para qualquer
// entrada que não seja um tempo não negativo.
export function parseSeekTime(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 ? value : null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const text = value.trim();

  if (text === '') {
    return null;
  }

  const parts = text.split(SEEK_TIME_PART_SEPARATOR);

  if (parts.length > SEEK_TIME_MAX_PARTS) {
    return null;
  }

  return parseSeekParts(parts);
}

export function formatSeekTime(seconds) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR);
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const remainder = totalSeconds % SECONDS_PER_MINUTE;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(TIME_PAD_LENGTH, '0')}:${String(remainder).padStart(TIME_PAD_LENGTH, '0')}`;
  }

  return formatDuration(totalSeconds);
}

// Barra textual `🔘▬▬▭▭` com o marcador na fração percorrida da faixa.
export function buildProgressBar(positionMs, durationSeconds, length = PROGRESS_BAR_LENGTH) {
  const totalMs = Math.max(0, durationSeconds) * 1000;
  const clampedPosition = Math.min(Math.max(0, positionMs), totalMs);
  const ratio = totalMs > 0 ? clampedPosition / totalMs : 0;
  const markerIndex = Math.min(length - 1, Math.floor(ratio * length));
  const elapsed = PROGRESS_BAR_FILLED.repeat(markerIndex);
  const remaining = PROGRESS_BAR_TRACK.repeat(Math.max(0, length - markerIndex - 1));

  return `${elapsed}${PROGRESS_BAR_MARKER}${remaining}`;
}
