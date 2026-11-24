import { PermissionFlagsBits } from 'discord.js';

export const REQUIRED_VOICE_PERMISSIONS = Object.freeze([
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.Connect,
  PermissionFlagsBits.Speak,
]);
