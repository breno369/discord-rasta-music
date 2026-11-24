import { Events } from 'discord.js';

import * as musicService from '../../services/music-service.js';
import { getVoiceChannelId } from '../../voice/state.js';

export const eventName = Events.VoiceStateUpdate;

function isVoiceChannelEmpty(guild, channelId) {
  const channel = guild.channels.cache.get(channelId);

  if (!channel) {
    return true;
  }

  return channel.members.every((member) => member.user.bot);
}

export async function handler(_oldState, newState) {
  if (newState.member?.user?.bot) {
    return;
  }

  const guildId = newState.guild.id;

  if (!musicService.hasSession(guildId)) {
    return;
  }

  const channelId = getVoiceChannelId(guildId);

  if (!channelId || !isVoiceChannelEmpty(newState.guild, channelId)) {
    return;
  }

  musicService.disconnect(guildId);
}
