import { randomUUID } from 'node:crypto';

import { MessageFlags } from 'discord.js';

import {
  dispatchConfirmation,
  dispatchSyncResult,
  replyWithConfirm,
  replyWithSyncPicker,
} from '../../commands/music/response.js';
import {
  CONFIRM_ADD_ACTION,
  CONFIRM_ACTION_ID_SEPARATOR,
  CONFIRM_ALREADY_SELECTED_RESPONSE,
  SEARCH_SELECTION_FAILED_RESPONSE,
  SEARCH_SELECTION_OWNER_RESPONSE,
} from '../../constants/commands.js';
import {
  SEARCH_SELECTION_FAILED_ERROR,
  SEARCH_SELECTION_NOT_FOUND_ERROR,
  SEARCH_SELECTION_STALE_ERROR,
} from '../../constants/errors.js';
import { CHOICE_BUTTON_ID_PREFIX, SEARCH_MENU_ID_PREFIX } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';

function getErrorState(selection) {
  return selection.errorState ?? { content: SEARCH_SELECTION_FAILED_RESPONSE };
}

// Menus e botões não aceitam flags: recusas vão como resposta efêmera feita
// antes de a interação ser reconhecida.
function notify(interaction, content) {
  interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch((error) => {
    logger.error({ err: error, id: interaction.customId }, SEARCH_SELECTION_FAILED_ERROR);
  });
}

function getOwnedSelection(interaction, customId = interaction.customId) {
  const selection = musicService.getSelection(customId);

  if (!selection) {
    logger.error({ id: customId }, SEARCH_SELECTION_NOT_FOUND_ERROR);
    notify(interaction, SEARCH_SELECTION_FAILED_RESPONSE);
    return null;
  }

  if (selection.ownerId !== interaction.user.id) {
    logger.warn({ id: customId }, SEARCH_SELECTION_STALE_ERROR);
    notify(interaction, SEARCH_SELECTION_OWNER_RESPONSE);
    return null;
  }

  return selection;
}

// O valor do menu identifica o índice do resultado; o estado é consultado de
// novo para pegar a cópia atualizada do vídeo escolhido.
function getSelectedResult(selection, values) {
  const value = values.at(0);
  const index = Number(value?.split(':').at(-1));
  const current = musicService.getSelection(selection.customId) ?? selection;

  return current.results[index] ?? null;
}

export function getChoiceSelectionId(customId) {
  return customId
    .slice(CHOICE_BUTTON_ID_PREFIX.length)
    .slice(0, -CONFIRM_ACTION_ID_SEPARATOR.length - CONFIRM_ADD_ACTION.length);
}

// `choice:<id da confirmação>:add` — o id da seleção vem do próprio customId.
function parseChoiceButtonId(customId) {
  const body = customId.slice(CHOICE_BUTTON_ID_PREFIX.length);
  const separatorIndex = body.lastIndexOf(CONFIRM_ACTION_ID_SEPARATOR);

  return { selectionId: body.slice(0, separatorIndex), action: body.slice(separatorIndex + 1) };
}

async function pickVideo(interaction, selection) {
  const result = getSelectedResult(selection, interaction.values);

  if (!result) {
    logger.error({ id: interaction.customId }, SEARCH_SELECTION_NOT_FOUND_ERROR);
    notify(interaction, SEARCH_SELECTION_FAILED_RESPONSE);
    return;
  }

  if (result.video.id === selection.preferredVideoId) {
    await interaction.deferUpdate();
    await interaction
      .followUp({ content: CONFIRM_ALREADY_SELECTED_RESPONSE, flags: MessageFlags.Ephemeral })
      .catch((error) => {
        logger.error({ err: error, id: interaction.customId }, SEARCH_SELECTION_FAILED_ERROR);
      });
    return;
  }

  if (!musicService.updateSelection(selection.customId, { preferredVideoId: result.video.id })) {
    logger.warn({ id: interaction.customId }, SEARCH_SELECTION_STALE_ERROR);
    notify(interaction, getErrorState(selection).content);
    return;
  }

  await replyWithSyncPicker(interaction, { ...selection, preferredVideoId: result.video.id });
}

// A confirmação abre com a busca sincronizada: o YouTube devolve a página de
// resultados nos componentes, então os vídeos são lidos da API e o primeiro
// vira a opção padrão.
async function openConfirmation(interaction, selection) {
  const customId = `${SEARCH_MENU_ID_PREFIX}${randomUUID()}`;
  const synced = await musicService.syncConfirmation(interaction, selection, customId);

  if (!synced.ok) {
    await dispatchSyncResult(interaction, synced, getErrorState(selection));
    return;
  }

  await replyWithConfirm(interaction, musicService.getSelection(customId));
}

export async function handleSearchSelect(interaction) {
  const selection = getOwnedSelection(interaction);

  if (!selection) {
    return;
  }

  try {
    if (selection.stage === 'results') {
      await openConfirmation(interaction, selection);
      return;
    }

    await pickVideo(interaction, selection);
  } catch (error) {
    logger.error({ err: error, id: interaction.customId }, SEARCH_SELECTION_FAILED_ERROR);
    await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
  }
}

export async function handleSearchAdd(interaction) {
  const { selectionId, action } = parseChoiceButtonId(interaction.customId);
  const selection = getOwnedSelection(interaction, selectionId);

  if (!selection) {
    return;
  }

  if (action !== CONFIRM_ADD_ACTION) {
    notify(interaction, SEARCH_SELECTION_FAILED_RESPONSE);
    return;
  }

  if (!musicService.claimSelection(selectionId)) {
    logger.warn({ id: selectionId }, SEARCH_SELECTION_STALE_ERROR);
    notify(interaction, getErrorState(selection).content);
    return;
  }

  try {
    await dispatchConfirmation(
      interaction,
      await musicService.enqueueSelection(interaction, selectionId),
      getErrorState(selection),
    );
  } catch (error) {
    logger.error({ err: error, id: selectionId }, SEARCH_SELECTION_FAILED_ERROR);
    await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
  }
}

export function isSearchMenu(customId) {
  return typeof customId === 'string' && customId.startsWith(SEARCH_MENU_ID_PREFIX);
}

export function isChoiceButton(customId) {
  return typeof customId === 'string' && customId.startsWith(CHOICE_BUTTON_ID_PREFIX);
}
