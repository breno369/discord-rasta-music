import {
  AUDIO_FILTER_PRESETS,
  AUDIO_FILTERS,
  DEFAULT_AUDIO_FILTER,
  FFMPEG_FILTER_CHAIN_SEPARATOR,
  FFMPEG_VOLUME_FILTER_NAME,
  NEUTRAL_VOLUME_SCALAR,
} from '../constants/settings.js';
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

// O preset vem do domínio; o volume continua aplicado pelo `AudioResource`, que
// permite ajustar o nível sem reiniciar o processo FFmpeg.
export function getAudioFilterChain(filter) {
  return AUDIO_FILTER_PRESETS[normalizeAudioFilter(filter)] ?? '';
}

// A cadeia `-af` do FFmpeg recebe o preset seguido do filtro de volume.
export function buildFfmpegFilterChain(filter, volumeScalar = NEUTRAL_VOLUME_SCALAR) {
  const preset = getAudioFilterChain(filter);
  const volume = `${FFMPEG_VOLUME_FILTER_NAME}=${volumeScalar}`;

  return preset ? `${preset}${FFMPEG_FILTER_CHAIN_SEPARATOR}${volume}` : volume;
}

export function getAudioFilters() {
  return Object.keys(AUDIO_FILTER_PRESETS);
}

export { AUDIO_FILTERS };
