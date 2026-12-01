import { MessageFlags } from 'discord.js';

import { PANEL_OWNER_RESPONSE } from '../../constants/commands.js';
import { PANEL_UPDATED_INFO } from '../../constants/errors.js';
import {
  PANEL_ACTIONS,
  PANEL_BUTTON_ID_PREFIX,
  PANEL_ID_PART_COUNT,
  PANEL_ID_SEPARATOR,
} from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';

function parsePanelId(customId) {
  const parts = customId.slice(PANEL_BUTTON_ID_PREFIX.length).split(PANEL_ID_SEPARATOR);

  if (parts.length !== PANEL_ID_PART_COUNT) {
    return null;
  }

  const [guildId, action] = parts;

  return guildId && PANEL_ACTIONS.includes(action) ? { guildId, action } : null;
}

export function isPanelButton(customId) {
  return typeof customId === 'string' && customId.startsWith(PANEL_BUTTON_ID_PREFIX);
}

// O painel é público, mas só quem o abriu controla a sessão: o clique de outra
// pessoa vira um aviso efêmero e a mensagem publicada não muda.
async function replyWithNotice(interaction, content) {
  await interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch((error) => {
    logger.warn({ err: error, guildId: interaction.guildId }, PANEL_UPDATED_INFO);
  });
}

export async function handlePanelControl(interaction) {
  const parsed = parsePanelId(interaction.customId);

  if (!parsed || parsed.guildId !== interaction.guildId) {
    await replyWithNotice(interaction, PANEL_OWNER_RESPONSE);
    return;
  }

  if (!musicService.isPanelOwner(interaction.guildId, interaction.user.id)) {
    await replyWithNotice(interaction, PANEL_OWNER_RESPONSE);
    return;
  }

  const result = await musicService.panelAction(interaction, parsed.action);

  if (!result.ok) {
    await replyWithNotice(interaction, result.message);
    return;
  }

  await musicService.updatePanel(interaction, result);
  logger.info(
    { guildId: interaction.guildId, action: parsed.action, userId: interaction.user.id },
    PANEL_UPDATED_INFO,
  );
}
