import { SlashCommandBuilder } from 'discord.js';

import {
  SLEEPTIMER_COMMAND_DESCRIPTION,
  SLEEPTIMER_COMMAND_NAME,
  SLEEPTIMER_MINUTES_OPTION_DESCRIPTION,
  SLEEPTIMER_MINUTES_OPTION_NAME,
} from '../../constants/commands.js';
import { MAX_SLEEP_TIMER_MINUTES, SLEEP_TIMER_OFF_MINUTES } from '../../constants/settings.js';
import * as musicService from '../../services/music-service.js';
import { replyWithResult } from './response.js';

export const data = new SlashCommandBuilder()
  .setName(SLEEPTIMER_COMMAND_NAME)
  .setDescription(SLEEPTIMER_COMMAND_DESCRIPTION)
  .addIntegerOption((option) =>
    option
      .setName(SLEEPTIMER_MINUTES_OPTION_NAME)
      .setDescription(SLEEPTIMER_MINUTES_OPTION_DESCRIPTION)
      .setMinValue(SLEEP_TIMER_OFF_MINUTES)
      .setMaxValue(MAX_SLEEP_TIMER_MINUTES)
      .setRequired(true),
  );

export async function respond(interaction) {
  await replyWithResult(interaction, await musicService.sleepTimer(interaction));
}
