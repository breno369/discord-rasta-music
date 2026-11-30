import { Events } from 'discord.js';

import { VOICE_STATE_CHANGE_FAILED_ERROR } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { getVoiceChannelId, updateConnectionChannel } from '../../voice/state.js';

export const eventName = Events.VoiceStateUpdate;

function getBotId(guild) {
  return guild.members?.me?.id ?? guild.client?.user?.id ?? null;
}

function isSelfState(state, guild) {
  const botId = getBotId(guild) ?? state.client?.user?.id ?? null;

  return botId !== null && state.id === botId;
}

function isBotState(state, guild) {
  return Boolean(state.member?.user?.bot) || isSelfState(state, guild);
}

function isVoiceChannelEmpty(guild, channelId) {
  const voiceStates = guild.voiceStates?.cache;

  if (!voiceStates) {
    return false;
  }

  return !voiceStates.some((state) => state.channelId === channelId && !isBotState(state, guild));
}

function handleSelfState(newState) {
  const { guild } = newState;
  const guildId = guild.id;

  if (!musicService.hasSession(guildId)) {
    return;
  }

  if (!newState.channelId) {
    logger.info({ guildId }, 'Bot left the voice channel; closing music session.');
    musicService.disconnect(guildId);
    return;
  }

  const channelId = getVoiceChannelId(guildId);

  if (channelId && channelId !== newState.channelId) {
    updateConnectionChannel(guildId, newState.channelId);
    logger.info(
      { guildId, previous: channelId, current: newState.channelId },
      'Bot was moved to another voice channel.',
    );
  }
}

export async function handler(_oldState, newState) {
  const { guild } = newState;

  if (isSelfState(newState, guild)) {
    handleSelfState(newState);
    return;
  }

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
