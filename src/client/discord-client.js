import { Client, GatewayIntentBits, Partials } from 'discord.js';

import { LOGIN_FAILED_ERROR } from '../constants/errors.js';
import { logger } from '../utils/logger.js';

export function createClient() {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessages,
    ],
    partials: [Partials.Channel],
  });
}

export async function login(client, token) {
  try {
    await client.login(token);
  } catch (error) {
    logger.error({ err: error }, LOGIN_FAILED_ERROR);
    throw error;
  }
}
