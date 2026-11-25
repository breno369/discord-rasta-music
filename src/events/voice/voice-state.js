import { Events } from 'discord.js';

import { VOICE_STATE_CHANGE_FAILED_ERROR } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { getVoiceChannelId } from '../../voice/state.js';

export const eventName = Events.VoiceStateUpdate;

function getBotId(guild) {
  return guild.members?.me?.id ?? guild.client?.user?.id ?? null;
}

function isBotState(state, guild) {
  const botId = getBotId(guild) ?? state.client?.user?.id ?? null;

  return Boolean(state.member?.user?.bot) || (botId !== null && state.id === botId);
}

function isVoiceChannelEmpty(guild, channelId) {
  const voiceStates = guild.voiceStates?.cache;

  if (!voiceStates) {
    return false;
  }

  return !voiceStates.some((state) => state.channelId === channelId && !isBotState(state, guild));
}

export async function handler(_oldState, newState) {
  const { guild } = newState;

  if (isBotState(newState, guild)) {
    return;
  }

  const guildId = guild.id;

  if (!musicService.hasSession(guildId)) {
    return;
  }

  try {
    const channelId = getVoiceChannelId(guildId);

    if (!channelId || !isVoiceChannelEmpty(guild, channelId)) {
      return;
    }

    logger.info({ guildId, channelId }, 'Voice channel is empty; closing music session.');
    musicService.disconnect(guildId);
  } catch (error) {
    logger.error({ err: error, guildId }, VOICE_STATE_CHANGE_FAILED_ERROR);
  }
}
