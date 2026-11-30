import { VOICE_CONNECTION_ERROR } from '../constants/errors.js';

export function subscribe(connection, audioPlayer) {
  if (!connection) {
    throw new Error(VOICE_CONNECTION_ERROR);
  }

  return connection.subscribe(audioPlayer) ?? null;
}

export function unsubscribe(subscription) {
  subscription?.unsubscribe();
}
