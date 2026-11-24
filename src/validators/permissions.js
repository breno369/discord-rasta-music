import { BOT_PERMISSIONS_ERROR } from '../constants/errors.js';
import { REQUIRED_VOICE_PERMISSIONS } from '../constants/permissions.js';
import { ERROR_CODES } from '../constants/settings.js';
import { ValidationError } from './command.js';

export function validateBotPermissions(channel) {
  const botMember = channel.guild?.members?.me;

  if (!botMember) {
    throw new ValidationError(ERROR_CODES.BOT_PERMISSIONS, BOT_PERMISSIONS_ERROR);
  }

  const permissions = channel.permissionsFor(botMember);

  if (
    !permissions ||
    REQUIRED_VOICE_PERMISSIONS.some((permission) => !permissions.has(permission))
  ) {
    throw new ValidationError(ERROR_CODES.BOT_PERMISSIONS, BOT_PERMISSIONS_ERROR);
  }
}
