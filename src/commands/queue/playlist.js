import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  PLAYLIST_ADD_SUBCOMMAND,
  PLAYLIST_ADD_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_COMMAND_DESCRIPTION,
  PLAYLIST_COMMAND_NAME,
  PLAYLIST_CREATE_SUBCOMMAND,
  PLAYLIST_CREATE_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_DELETE_SUBCOMMAND,
  PLAYLIST_DELETE_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_LIST_SUBCOMMAND,
  PLAYLIST_LIST_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_NAME_OPTION_DESCRIPTION,
  PLAYLIST_NAME_OPTION_NAME,
  PLAYLIST_NEW_NAME_OPTION_DESCRIPTION,
  PLAYLIST_NEW_NAME_OPTION_NAME,
  PLAYLIST_OVERWRITE_OPTION_DESCRIPTION,
  PLAYLIST_OVERWRITE_OPTION_NAME,
  PLAYLIST_PLAY_SUBCOMMAND,
  PLAYLIST_PLAY_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_POSITION_OPTION_DESCRIPTION,
  PLAYLIST_POSITION_OPTION_NAME,
  PLAYLIST_REMOVE_SUBCOMMAND,
  PLAYLIST_REMOVE_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_RENAME_SUBCOMMAND,
  PLAYLIST_RENAME_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_SAVE_SUBCOMMAND,
  PLAYLIST_SAVE_SUBCOMMAND_DESCRIPTION,
  PLAYLIST_VIEW_SUBCOMMAND,
  PLAYLIST_VIEW_SUBCOMMAND_DESCRIPTION,
} from '../../constants/commands.js';
import { MIN_QUEUE_POSITION } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from '../music/response.js';

function addNameOption(subcommand, description = PLAYLIST_NAME_OPTION_DESCRIPTION) {
  return subcommand.addStringOption((option) =>
    option.setName(PLAYLIST_NAME_OPTION_NAME).setDescription(description).setRequired(true),
  );
}

export const data = new SlashCommandBuilder()
  .setName(PLAYLIST_COMMAND_NAME)
  .setDescription(PLAYLIST_COMMAND_DESCRIPTION)
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_CREATE_SUBCOMMAND)
        .setDescription(PLAYLIST_CREATE_SUBCOMMAND_DESCRIPTION),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_DELETE_SUBCOMMAND)
        .setDescription(PLAYLIST_DELETE_SUBCOMMAND_DESCRIPTION),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_RENAME_SUBCOMMAND)
        .setDescription(PLAYLIST_RENAME_SUBCOMMAND_DESCRIPTION),
    ).addStringOption((option) =>
      option
        .setName(PLAYLIST_NEW_NAME_OPTION_NAME)
        .setDescription(PLAYLIST_NEW_NAME_OPTION_DESCRIPTION)
        .setRequired(true),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_ADD_SUBCOMMAND)
        .setDescription(PLAYLIST_ADD_SUBCOMMAND_DESCRIPTION),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_REMOVE_SUBCOMMAND)
        .setDescription(PLAYLIST_REMOVE_SUBCOMMAND_DESCRIPTION),
    ).addIntegerOption((option) =>
      option
        .setName(PLAYLIST_POSITION_OPTION_NAME)
        .setDescription(PLAYLIST_POSITION_OPTION_DESCRIPTION)
        .setMinValue(MIN_QUEUE_POSITION)
        .setRequired(true),
    ),
  )
  .addSubcommand((subcommand) =>
    subcommand
      .setName(PLAYLIST_LIST_SUBCOMMAND)
      .setDescription(PLAYLIST_LIST_SUBCOMMAND_DESCRIPTION),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_VIEW_SUBCOMMAND)
        .setDescription(PLAYLIST_VIEW_SUBCOMMAND_DESCRIPTION),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_PLAY_SUBCOMMAND)
        .setDescription(PLAYLIST_PLAY_SUBCOMMAND_DESCRIPTION),
    ),
  )
  .addSubcommand((subcommand) =>
    addNameOption(
      subcommand
        .setName(PLAYLIST_SAVE_SUBCOMMAND)
        .setDescription(PLAYLIST_SAVE_SUBCOMMAND_DESCRIPTION),
    ).addBooleanOption((option) =>
      option
        .setName(PLAYLIST_OVERWRITE_OPTION_NAME)
        .setDescription(PLAYLIST_OVERWRITE_OPTION_DESCRIPTION)
        .setRequired(false),
    ),
  );

export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const subcommand = interaction.options.getSubcommand();
  const name = interaction.options.getString(PLAYLIST_NAME_OPTION_NAME);

  switch (subcommand) {
    case PLAYLIST_CREATE_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistCreate(interaction, name));
      return;
    case PLAYLIST_DELETE_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistDelete(interaction, name));
      return;
    case PLAYLIST_RENAME_SUBCOMMAND:
      await replyWithResult(
        interaction,
        await musicService.playlistRename(
          interaction,
          name,
          interaction.options.getString(PLAYLIST_NEW_NAME_OPTION_NAME, true),
        ),
      );
      return;
    case PLAYLIST_ADD_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistAddCurrent(interaction, name));
      return;
    case PLAYLIST_REMOVE_SUBCOMMAND:
      await replyWithResult(
        interaction,
        await musicService.playlistRemoveSong(
          interaction,
          name,
          interaction.options.getInteger(PLAYLIST_POSITION_OPTION_NAME, true),
        ),
      );
      return;
    case PLAYLIST_LIST_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistList(interaction));
      return;
    case PLAYLIST_VIEW_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistView(interaction, name));
      return;
    case PLAYLIST_PLAY_SUBCOMMAND:
      await replyWithResult(interaction, await musicService.playlistPlay(interaction, name));
      return;
    case PLAYLIST_SAVE_SUBCOMMAND:
      await replyWithResult(
        interaction,
        await musicService.playlistSave(
          interaction,
          name,
          interaction.options.getBoolean(PLAYLIST_OVERWRITE_OPTION_NAME) ?? false,
        ),
      );
      return;
    default:
      await replyWithResult(interaction, {
        ok: false,
        code: 'UNSUPPORTED_SUBCOMMAND',
        message: 'Subcomando não suportado.',
      });
  }
}
