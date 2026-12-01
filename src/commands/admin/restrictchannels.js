import { ChannelType, MessageFlags, SlashCommandBuilder } from 'discord.js';

import {
  RESTRICT_CHANNELS_ADD_SUBCOMMAND,
  RESTRICT_CHANNELS_ADD_SUBCOMMAND_DESCRIPTION,
  RESTRICT_CHANNELS_CHANNEL_OPTION_DESCRIPTION,
  RESTRICT_CHANNELS_CHANNEL_OPTION_NAME,
  RESTRICT_CHANNELS_CLEAR_SUBCOMMAND,
  RESTRICT_CHANNELS_CLEAR_SUBCOMMAND_DESCRIPTION,
  RESTRICT_CHANNELS_COMMAND_DESCRIPTION,
  RESTRICT_CHANNELS_COMMAND_NAME,
  RESTRICT_CHANNELS_LIST_SUBCOMMAND,
  RESTRICT_CHANNELS_LIST_SUBCOMMAND_DESCRIPTION,
  RESTRICT_CHANNELS_REMOVE_SUBCOMMAND,
  RESTRICT_CHANNELS_REMOVE_SUBCOMMAND_DESCRIPTION,
} from '../../constants/commands.js';
import * as musicService from '../../services/music-service.js';
import { validateAdminPermission } from '../../validators/permissions.js';
import { replyWithResult } from '../music/response.js';
import { replyWithAdminCheck } from './guard.js';

const TEXT_CHANNEL_TYPES = Object.freeze([ChannelType.GuildText, ChannelType.GuildAnnouncement]);

function addSubcommand(name, description) {
  return (subcommand) => subcommand.setName(name).setDescription(description);
}

const ADD = addSubcommand(
  RESTRICT_CHANNELS_ADD_SUBCOMMAND,
  RESTRICT_CHANNELS_ADD_SUBCOMMAND_DESCRIPTION,
);
const REMOVE = addSubcommand(
  RESTRICT_CHANNELS_REMOVE_SUBCOMMAND,
  RESTRICT_CHANNELS_REMOVE_SUBCOMMAND_DESCRIPTION,
);
const LIST = addSubcommand(
  RESTRICT_CHANNELS_LIST_SUBCOMMAND,
  RESTRICT_CHANNELS_LIST_SUBCOMMAND_DESCRIPTION,
);
const CLEAR = addSubcommand(
  RESTRICT_CHANNELS_CLEAR_SUBCOMMAND,
  RESTRICT_CHANNELS_CLEAR_SUBCOMMAND_DESCRIPTION,
);

export const data = new SlashCommandBuilder()
  .setName(RESTRICT_CHANNELS_COMMAND_NAME)
  .setDescription(RESTRICT_CHANNELS_COMMAND_DESCRIPTION)
  .addSubcommand((subcommand) =>
    ADD(subcommand).addChannelOption((option) =>
      option
        .setName(RESTRICT_CHANNELS_CHANNEL_OPTION_NAME)
        .setDescription(RESTRICT_CHANNELS_CHANNEL_OPTION_DESCRIPTION)
        .addChannelTypes(...TEXT_CHANNEL_TYPES)
        .setRequired(false),
    ),
  )
  .addSubcommand((subcommand) =>
    REMOVE(subcommand).addChannelOption((option) =>
      option
        .setName(RESTRICT_CHANNELS_CHANNEL_OPTION_NAME)
        .setDescription(RESTRICT_CHANNELS_CHANNEL_OPTION_DESCRIPTION)
        .addChannelTypes(...TEXT_CHANNEL_TYPES)
        .setRequired(false),
    ),
  )
  .addSubcommand((subcommand) => LIST(subcommand))
  .addSubcommand((subcommand) => CLEAR(subcommand));

// `canal` omitido usa o canal atual; `adicionar` valida canal de texto no serviço.
function getTargetChannel(interaction) {
  return (
    interaction.options.getChannel(RESTRICT_CHANNELS_CHANNEL_OPTION_NAME) ?? interaction.channel
  );
}

function getTargetChannelId(interaction) {
  return getTargetChannel(interaction)?.id ?? interaction.channelId;
}

async function runSubcommand(interaction, subcommand) {
  switch (subcommand) {
    case RESTRICT_CHANNELS_ADD_SUBCOMMAND:
      return musicService.restrictChannelsAdd(interaction, getTargetChannel(interaction));
    case RESTRICT_CHANNELS_REMOVE_SUBCOMMAND:
      return musicService.restrictChannelsRemove(interaction, getTargetChannelId(interaction));
    case RESTRICT_CHANNELS_LIST_SUBCOMMAND:
      return musicService.restrictChannelsList(interaction);
    default:
      return musicService.restrictChannelsClear(interaction);
  }
}

// `adicionar` e `remover` mudam o servidor; `listar` e `limpar` também exigem
// administração, para ninguém reabrir os comandos de música indevidamente.
export async function respond(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const allowed = await replyWithAdminCheck(interaction, RESTRICT_CHANNELS_COMMAND_NAME, () =>
    validateAdminPermission(interaction),
  );

  if (!allowed) {
    return;
  }

  const subcommand = interaction.options.getSubcommand();
  await replyWithResult(interaction, await runSubcommand(interaction, subcommand));
}
