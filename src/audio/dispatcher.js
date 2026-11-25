import { createAudioResource, StreamType } from '@discordjs/voice';

import { createFfmpegStream } from '../utils/ffmpeg.js';
import { toScalarVolume } from './volume.js';

export function createAudioStreamResource(audioInput, volume) {
  const stream = createFfmpegStream(audioInput, toScalarVolume(volume));
  const resource = createAudioResource(stream, {
    inputType: StreamType.OggOpus,
    metadata: { audioInput },
  });

  return resource;
}
