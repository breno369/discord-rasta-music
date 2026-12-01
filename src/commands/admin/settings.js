import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  ADMIN_PERMISSION_RESPONSE,
  SETTINGS_COMMAND_DESCRIPTION,
  SETTINGS_COMMAND_NAME,
  SETTINGS_IDLE_OPTION_DESCRIPTION,
  SETTINGS_IDLE_OPTION_NAME,
  SETTINGS_IDLE_SUBCOMMAND,
  SETTINGS_IDLE_SUBCOMMAND_DESCRIPTION,
  SETTINGS_VIEW_SUBCOMMAND,
  SETTINGS_VIEW_SUBCOMMAND_DESCRIPTION,
  SETTINGS_VOLUME_OPTION_DESCRIPTION,
  SETTINGS_VOLUME_OPTION_NAME,
  SETTINGS_VOLUME_SUBCOMMAND,
  SETTINGS_VOLUME_SUBCOMMAND_DESCRIPTION,
  VALIDATION_RESPONSES,
} from '../../constants/commands.js';
import { VALIDATION_FAILED_WARNING } from '../../constants/errors.js';
import {
  MAX_IDLE_TIMEOUT_MS,
  MAX_VOLUME,
  MIN_IDLE_TIMEOUT_MS,
  MIN_VOLUME,
} from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { ValidationError } from '../../validators/command.js';
import { validateAdminPermission } from '../../validators/permissions.js';
import { replyWithResult } from '../music/response.js';

export const data = new SlashCommandBuilder()
  .setName(SETTINGS_COMMAND_NAME)
  .setDescription(SETTINGS_COMMAND_DESCRIPTION)
  .addSubcommand((subcommand) =>
    subcommand
      .setName(SETTINGS_VIEW_SUBCOMMAND)
      .setDescription(SETTINGS_VIEW_SUBCOMMAND_DESCRIPTION),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName(SETTINGS_VOLUME_SUBCOMMAND)
      .setDescription(SETTINGS_VOLUME_SUBCOMMAND_DESCRIPTION)
      .addIntegerOption((option) =>
        option
          .setName(SETTINGS_VOLUME_OPTION_NAME)
          .setDescription(SETTINGS_VOLUME_OPTION_DESCRIPTION)
          .setMinValue(MIN_VOLUME)
          .setMaxValue(MAX_VOLUME)
          .setRequired(true),
      ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName(SETTINGS_IDLE_SUBCOMMAND)
      .setDescription(SETTINGS_IDLE_SUBCOMMAND_DESCRIPTION)
      .addIntegerOption((option) =>
        option
          .setName(SETTINGS_IDLE_OPTION_NAME)
          .setDescription(SETTINGS_IDLE_OPTION_DESCRIPTION)
          .setMinValue(Math.ceil(MIN_IDLE_TIMEOUT_MS / 1000))
          .setMaxValue(Math.floor(MAX_IDLE_TIMEOUT_MS / 1000))
          .setRequired(true),
      ),
  );

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === SETTINGS_VIEW_SUBCOMMAND) {
    await replyWithResult(interaction, await musicService.settingsView(interaction));
    return;
  }

  try {
    validateAdminPermission(interaction);
  } catch (error) {
    if (error instanceof ValidationError) {
      logger.warn(
        { err: error, command: SETTINGS_COMMAND_NAME, subcommand, userId: interaction.user.id },
        VALIDATION_FAILED_WARNING,
      );
      await interaction.editReply({
        content: VALIDATION_RESPONSES[error.code] ?? ADMIN_PERMISSION_RESPONSE,
      });
      return;
    }

    throw error;
  }

  if (subcommand === SETTINGS_VOLUME_SUBCOMMAND) {
    const level = interaction.options.getInteger(SETTINGS_VOLUME_OPTION_NAME, true);
    await replyWithResult(interaction, await musicService.settingsSetVolume(interaction, level));
    return;
  }

  const seconds = interaction.options.getInteger(SETTINGS_IDLE_OPTION_NAME, true);
  await replyWithResult(interaction, await musicService.settingsSetIdle(interaction, seconds));
}
