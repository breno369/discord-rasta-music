import { SlashCommandBuilder } from 'discord.js';

import {
  MUSICPANEL_COMMAND_DESCRIPTION,
  MUSICPANEL_COMMAND_NAME,
} from '../../constants/commands.js';
import { PANEL_SEND_FAILED_WARNING } from '../../constants/errors.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';
import { buildMusicPanelPayload, replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(MUSICPANEL_COMMAND_NAME)
  .setDescription(MUSICPANEL_COMMAND_DESCRIPTION);

// O painel é público: a mensagem enviada é o próprio controle e os avisos de
// faixa atualizam esse embed em vez de criar uma mensagem por música.
export async function respond(interaction) {
  const result = await musicService.openMusicPanel(interaction);

  if (!result.ok) {
    await replyWithResult(interaction, result);
    return;
  }

  try {
    const message = await interaction.reply({
      ...buildMusicPanelPayload(result.snapshot, interaction.guildId),
      fetchReply: true,
    });

    musicService.registerPanel(interaction, message);
  } catch (error) {
    logger.error({ err: error, guildId: interaction.guildId }, PANEL_SEND_FAILED_WARNING);
    await replyWithResult(interaction, { ok: false });
  }
}
