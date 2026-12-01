import { createAudioResource, StreamType } from '@discordjs/voice';

import {
  DEFAULT_PLAYBACK_SPEED,
  MILLISECONDS_PER_SECOND,
  NEUTRAL_VOLUME_SCALAR,
} from '../constants/settings.js';
import { createFfmpegStream } from '../utils/ffmpeg.js';
import { applyVolume } from './filters.js';

// A posição é medida pelo `AudioResource`: `playbackDuration` anda com o áudio
// consumido e congela na pausa. Nunca se consome o stream (`read()`) aqui.
function readPlayedMs(resource) {
  const playedMs = Number(resource?.playbackDuration);

  return Number.isFinite(playedMs) ? Math.max(0, playedMs) : 0;
}

// `positionMs` = base (`seekSeconds`) + tempo real decorrido do recurso atual.
function createPositionTracker(startOffsetMs = 0) {
  let baseMs = Math.max(0, startOffsetMs);
  let playedMs = 0;

  return {
    // Move para um instante absoluto da faixa (seek).
    seekTo(targetMs) {
      baseMs = Math.max(0, targetMs);
      playedMs = 0;
    },
    // `playbackDuration` é cumulativo: substitui, não soma.
    sync(resource) {
      playedMs = readPlayedMs(resource);
    },
    getPositionMs() {
      return baseMs + playedMs;
    },
  };
}

// O ganho continua no `AudioResource` (ajuste imediato de volume); a cadeia do
// FFmpeg recebe apenas o preset de filtro ativo mais um volume neutro. O
// `seekSeconds` recomeça a leitura no ponto pedido e a posição passa a ser
// contada a partir dele.
export function createAudioStreamResource(
  audioInput,
  volume,
  filter = undefined,
  { seekSeconds = 0, speed = DEFAULT_PLAYBACK_SPEED } = {},
) {
  const stream = createFfmpegStream(audioInput, NEUTRAL_VOLUME_SCALAR, filter, {
    seekSeconds,
    speed,
  });
  const resource = createAudioResource(stream, {
    inputType: StreamType.OggOpus,
    inlineVolume: true,
    metadata: { audioInput },
  });
  const tracker = createPositionTracker(Math.max(0, seekSeconds) * MILLISECONDS_PER_SECOND);

  applyVolume(resource, volume);

  return { resource, tracker };
}
