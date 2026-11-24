import { VOICE_CONNECTION_ERROR } from '../constants/errors.js';

export function subscribe(connection, audioPlayer) {
  if (!connection) {
    throw new Error(VOICE_CONNECTION_ERROR);
  }

  connection.subscribe(audioPlayer);
}

export function unsubscribe(connection) {
  if (connection) {
    connection.unsubscribe();
  }
}
