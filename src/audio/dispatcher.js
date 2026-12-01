import { createAudioResource, StreamType } from '@discordjs/voice';

import { NEUTRAL_VOLUME_SCALAR } from '../constants/settings.js';
import { createFfmpegStream } from '../utils/ffmpeg.js';
import { applyVolume } from './filters.js';

// O ganho continua no `AudioResource` (ajuste imediato de volume); a cadeia do
// FFmpeg recebe apenas o preset de filtro ativo mais um volume neutro.
export function createAudioStreamResource(audioInput, volume, filter = undefined) {
  const stream = createFfmpegStream(audioInput, NEUTRAL_VOLUME_SCALAR, filter);
  const resource = createAudioResource(stream, {
    inputType: StreamType.OggOpus,
    inlineVolume: true,
    metadata: { audioInput },
  });

  applyVolume(resource, volume);

  return resource;
}
