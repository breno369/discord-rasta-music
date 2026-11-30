import { createAudioResource, StreamType } from '@discordjs/voice';

import { createFfmpegStream } from '../utils/ffmpeg.js';
import { applyVolume } from './filters.js';

export function createAudioStreamResource(audioInput, volume) {
  const stream = createFfmpegStream(audioInput);
  const resource = createAudioResource(stream, {
    inputType: StreamType.OggOpus,
    inlineVolume: true,
    metadata: { audioInput },
  });

  applyVolume(resource, volume);

  return resource;
}
