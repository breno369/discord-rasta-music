import { createAudioResource, StreamType } from '@discordjs/voice';

import { createFfmpegStream } from '../utils/ffmpeg.js';
import { toScalarVolume } from './volume.js';

export function createAudioStreamResource(streamUrl, volume) {
  const stream = createFfmpegStream(streamUrl, toScalarVolume(volume));
  const resource = createAudioResource(stream, {
    inputType: StreamType.OggOpus,
    metadata: { streamUrl },
  });

  return resource;
}
