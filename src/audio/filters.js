import { toScalarVolume } from './volume.js';

export function applyVolume(resource, volume) {
  if (!resource?.volume) {
    return false;
  }

  resource.volume.setVolumeLogarithmic(toScalarVolume(volume));

  return true;
}
