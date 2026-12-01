import {
  AUDIO_FILTER_PRESETS,
  AUDIO_FILTERS,
  DEFAULT_AUDIO_FILTER,
  DEFAULT_PLAYBACK_SPEED,
  FFMPEG_FILTER_CHAIN_SEPARATOR,
  FFMPEG_SPEED_FILTER_NAME,
  FFMPEG_VOLUME_FILTER_NAME,
  MAX_PLAYBACK_SPEED,
  MIN_PLAYBACK_SPEED,
  NEUTRAL_VOLUME_SCALAR,
} from '../constants/settings.js';
import { roundSeconds } from '../utils/time.js';
import { toScalarVolume } from './volume.js';

export function applyVolume(resource, volume) {
  if (!resource?.volume) {
    return false;
  }

  resource.volume.setVolumeLogarithmic(toScalarVolume(volume));

  return true;
}

export function isValidAudioFilter(filter) {
  return Object.hasOwn(AUDIO_FILTER_PRESETS, filter);
}

export function normalizeAudioFilter(filter) {
  return isValidAudioFilter(filter) ? filter : DEFAULT_AUDIO_FILTER;
}

// O `atempo` do FFmpeg aceita apenas 0.5–2.0 por instância; o valor fora do
// intervalo cai para 1x em vez de derrubar a cadeia inteira.
export function normalizePlaybackSpeed(speed) {
  const value = Number(speed);

  if (!Number.isFinite(value) || value < MIN_PLAYBACK_SPEED || value > MAX_PLAYBACK_SPEED) {
    return DEFAULT_PLAYBACK_SPEED;
  }

  return value;
}

// O preset vem do domínio; o volume continua aplicado pelo `AudioResource`, que
// permite ajustar o nível sem reiniciar o processo FFmpeg.
export function getAudioFilterChain(filter) {
  return AUDIO_FILTER_PRESETS[normalizeAudioFilter(filter)] ?? '';
}

export function buildSpeedFilterChain(speed) {
  const value = normalizePlaybackSpeed(speed);

  return value === DEFAULT_PLAYBACK_SPEED
    ? ''
    : `${FFMPEG_SPEED_FILTER_NAME}=${roundSeconds(value, 2)}`;
}

function joinFilterChain(filters) {
  return filters.filter((entry) => entry !== '').join(FFMPEG_FILTER_CHAIN_SEPARATOR);
}

// A cadeia `-af` do FFmpeg recebe o preset, a velocidade escolhida e o filtro de
// volume; velocidades podem ser combinadas com qualquer preset.
export function buildFfmpegFilterChain(
  filter,
  volumeScalar = NEUTRAL_VOLUME_SCALAR,
  speed = DEFAULT_PLAYBACK_SPEED,
) {
  const preset = getAudioFilterChain(filter);
  const chain = joinFilterChain([
    preset,
    buildSpeedFilterChain(speed),
    `${FFMPEG_VOLUME_FILTER_NAME}=${volumeScalar}`,
  ]);

  return chain;
}

export function getAudioFilters() {
  return Object.keys(AUDIO_FILTER_PRESETS);
}

// O `/filter` liga a velocidade apenas quando ela muda; o preset "Velocidade"
// sozinho mantém a faixa na velocidade atual.
export function resolveFilterSelection(filter, speed) {
  const preset = normalizeAudioFilter(filter);
  const requested = Number(speed);
  const hasSpeed = Number.isFinite(requested);

  if (!hasSpeed) {
    return { filter: preset, speed: DEFAULT_PLAYBACK_SPEED };
  }

  return { filter: preset, speed: normalizePlaybackSpeed(requested) };
}

export { AUDIO_FILTERS };
