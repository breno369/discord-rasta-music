import { randomUUID } from 'node:crypto';

import { MessageFlags } from 'discord.js';

import {
  buildConfirmPayload,
  buildSyncPickerPayload,
  dispatchConfirmation,
  dispatchSyncResult,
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
import {
  CHOICE_BUTTON_ID_PREFIX,
  SEARCH_MENU_ID_PREFIX,
  SOURCES,
} from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { logger } from '../../utils/logger.js';

function getErrorState(selection) {
  return selection.errorState ?? { content: SEARCH_SELECTION_FAILED_RESPONSE };
}

async function notify(interaction, content) {
  const payload = { content, flags: MessageFlags.Ephemeral };

  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload);
      return;
    }

    await interaction.reply(payload);
  } catch (error) {
    logger.error({ err: error, id: interaction.customId }, SEARCH_SELECTION_FAILED_ERROR);
  }
}

function getOwnedSelection(interaction, customId = interaction.customId) {
  const selection = musicService.getSelection(customId);

  if (!selection) {
    logger.error({ id: customId }, SEARCH_SELECTION_NOT_FOUND_ERROR);
    return { error: SEARCH_SELECTION_FAILED_RESPONSE };
  }

  if (selection.ownerId !== interaction.user.id) {
    logger.warn({ id: customId }, SEARCH_SELECTION_STALE_ERROR);
    return { error: SEARCH_SELECTION_OWNER_RESPONSE };
  }

  return { selection };
}

function getSelectedResult(selection, values) {
  const value = values.at(0);
  const index = Number(value?.split(':').at(-1));
  const current = musicService.getSelection(selection.customId) ?? selection;

  return current.results[index] ?? null;
}

async function replyWithSelectionError(interaction, content) {
  await notify(interaction, content);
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
    await notify(interaction, SEARCH_SELECTION_FAILED_RESPONSE);
    return;
  }

  if (result.video.id === selection.preferredVideoId) {
    await interaction
      .followUp({ content: CONFIRM_ALREADY_SELECTED_RESPONSE, flags: MessageFlags.Ephemeral })
      .catch((error) => {
        logger.error({ err: error, id: interaction.customId }, SEARCH_SELECTION_FAILED_ERROR);
      });
    return;
  }

  if (!musicService.updateSelection(selection.customId, { preferredVideoId: result.video.id })) {
    logger.warn({ id: interaction.customId }, SEARCH_SELECTION_STALE_ERROR);
    await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
    return;
  }

  const updated = { ...selection, preferredVideoId: result.video.id };
  await interaction.editReply(buildSyncPickerPayload(updated).payload);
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

  const confirmation = musicService.getSelection(customId);
  await interaction.editReply(buildConfirmPayload(confirmation).payload);
}

export async function handleSearchSelect(interaction) {
  const owned = getOwnedSelection(interaction);

  if (owned.error) {
    await replyWithSelectionError(interaction, owned.error);
    return;
  }

  const { selection } = owned;

  try {
    await interaction.deferUpdate();

    if (selection.stage === 'results') {
      if (selection.source === SOURCES.YOUTUBE) {
        if (!musicService.claimSelection(selection.customId)) {
          logger.warn({ id: selection.customId }, SEARCH_SELECTION_STALE_ERROR);
          await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
          return;
        }

        const result = await musicService.enqueueSelection(
          interaction,
          selection.customId,
          interaction.values?.[0],
        );

        if (!result.ok) {
          musicService.releaseSelection(selection.customId);
        }

        await dispatchSyncResult(interaction, result, getErrorState(selection));
        return;
      }

      await openConfirmation(interaction, selection);
      return;
    }

    await pickVideo(interaction, selection);
  } catch (error) {
    logger.error(
      {
        err: error,
        customId: interaction.customId,
        values: interaction.values ?? null,
        guildId: interaction.guildId,
        userId: interaction.user.id,
      },
      SEARCH_SELECTION_FAILED_ERROR,
    );
    await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
  }
}

export async function handleSearchAdd(interaction) {
  const { selectionId, action } = parseChoiceButtonId(interaction.customId);
  const owned = getOwnedSelection(interaction, selectionId);

  if (owned.error) {
    await replyWithSelectionError(interaction, owned.error);
    return;
  }

  const { selection } = owned;

  if (action !== CONFIRM_ADD_ACTION) {
    await replyWithSelectionError(interaction, SEARCH_SELECTION_FAILED_RESPONSE);
    return;
  }

  try {
    await interaction.deferUpdate();

    if (!musicService.claimSelection(selectionId)) {
      logger.warn({ id: selectionId }, SEARCH_SELECTION_STALE_ERROR);
      await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
      return;
    }

    const result = await musicService.enqueueSelection(interaction, selectionId);

    if (!result.ok) {
      musicService.releaseSelection(selectionId);
    }

    await dispatchConfirmation(interaction, result, getErrorState(selection));
  } catch (error) {
    musicService.releaseSelection(selectionId);
    logger.error(
      {
        err: error,
        customId: interaction.customId,
        values: interaction.values ?? null,
        guildId: interaction.guildId,
        userId: interaction.user.id,
      },
      SEARCH_SELECTION_FAILED_ERROR,
    );
    await dispatchSyncResult(interaction, { ok: false }, getErrorState(selection));
  }
}

export function isSearchMenu(customId) {
  return typeof customId === 'string' && customId.startsWith(SEARCH_MENU_ID_PREFIX);
}

export function isChoiceButton(customId) {
  return typeof customId === 'string' && customId.startsWith(CHOICE_BUTTON_ID_PREFIX);
}
