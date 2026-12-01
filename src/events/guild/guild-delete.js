import { Events } from 'discord.js';

import * as musicService from '../../services/music-service.js';

export const eventName = Events.GuildDelete;

// O bot foi removido da guild: a sessão de música não tem mais motivo para
// existir, então o Player, a conexão de voz e o estado em memória são liberados.
export async function handler(guild) {
  if (guild?.id) {
    musicService.destroySession(guild.id);
  }
}
