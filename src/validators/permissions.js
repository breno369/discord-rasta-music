import { PermissionFlagsBits } from 'discord.js';

import { ADMIN_PERMISSION_ERROR, BOT_PERMISSIONS_ERROR } from '../constants/errors.js';
import { REQUIRED_VOICE_PERMISSIONS } from '../constants/permissions.js';
import { ERROR_CODES } from '../constants/settings.js';
import { ValidationError } from './command.js';

function hasPermission(source, permission) {
  if (!source) {
    return false;
  }

  if (typeof source.has === 'function') {
    return source.has(permission);
  }

  if (typeof source === 'bigint') {
    return (source & permission) === permission;
  }

  return false;
}

export function validateBotPermissions(channel) {
  const botMember = channel.guild?.members?.me;

  if (!botMember) {
    throw new ValidationError(ERROR_CODES.BOT_PERMISSIONS, BOT_PERMISSIONS_ERROR);
  }

  const permissions = channel.permissionsFor(botMember);

  if (
    !permissions ||
    REQUIRED_VOICE_PERMISSIONS.some((permission) => !hasPermission(permissions, permission))
  ) {
    throw new ValidationError(ERROR_CODES.BOT_PERMISSIONS, BOT_PERMISSIONS_ERROR);
  }
}

export function validateAdminPermission(interaction) {
  const isOwner = interaction.guild?.ownerId === interaction.user?.id;
  const permissions = interaction.memberPermissions ?? interaction.member?.permissions;

  if (
    isOwner ||
    hasPermission(permissions, PermissionFlagsBits.Administrator) ||
    hasPermission(permissions, PermissionFlagsBits.ManageGuild)
  ) {
    return;
  }

  throw new ValidationError(ERROR_CODES.ADMIN_PERMISSION, ADMIN_PERMISSION_ERROR);
}
