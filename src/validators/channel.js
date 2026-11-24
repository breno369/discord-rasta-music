import { USER_NOT_IN_VOICE_ERROR, VOICE_CHANNEL_MISMATCH_ERROR } from '../constants/errors.js';
import { ERROR_CODES } from '../constants/settings.js';
import { ValidationError } from './command.js';

export function validateVoiceChannel(interaction) {
  const channel = interaction.member?.voice?.channel;

  if (!channel) {
    throw new ValidationError(ERROR_CODES.USER_NOT_IN_VOICE, USER_NOT_IN_VOICE_ERROR);
  }

  return channel;
}

export function validateVoiceState(interaction, botChannelId) {
  const channel = validateVoiceChannel(interaction);

  if (botChannelId && channel.id !== botChannelId) {
    throw new ValidationError(ERROR_CODES.VOICE_CHANNEL_MISMATCH, VOICE_CHANNEL_MISMATCH_ERROR);
  }

  return channel;
}
