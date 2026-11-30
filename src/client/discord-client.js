import { Client, GatewayIntentBits, Partials } from 'discord.js';

import { CLIENT_ERROR, LOGIN_FAILED_ERROR } from '../constants/errors.js';
import { logger } from '../utils/logger.js';

export function createClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessages,
    ],
    partials: [Partials.Channel],
  });

  client.on('error', (error) => {
    logger.error({ err: error }, CLIENT_ERROR);
  });

  return client;
}

export async function login(client, token) {
  try {
    await client.login(token);
  } catch (error) {
    logger.error({ err: error }, LOGIN_FAILED_ERROR);
    throw error;
  }
}
