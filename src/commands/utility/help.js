import {
  ApplicationCommandOptionType,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';

import {
  HELP_COMMAND_CATEGORIES,
  HELP_COMMAND_DESCRIPTION,
  HELP_COMMAND_NAME,
  HELP_COMMAND_OPTION_DESCRIPTION,
  HELP_COMMAND_OPTION_NAME,
  HELP_COMMAND_USAGE_TEMPLATE,
  HELP_CATEGORY_LABELS,
  HELP_CATEGORY_ORDER,
  HELP_DETAILS_CATEGORY_FIELD_NAME,
  HELP_DETAILS_OPTIONS_FIELD_NAME,
  HELP_DETAILS_SUBCOMMANDS_FIELD_NAME,
  HELP_DETAILS_TITLE_TEMPLATE,
  HELP_DETAILS_USAGE_FIELD_NAME,
  HELP_DETAILS_USAGE_TEMPLATE,
  HELP_EMBED_FOOTER_TEMPLATE,
  HELP_EMBED_TITLE,
  HELP_FALLBACK_DESCRIPTION,
  HELP_OPTION_ITEM_TEMPLATE,
  HELP_SUBCOMMAND_ITEM_TEMPLATE,
  HELP_UNKNOWN_COMMAND_TEMPLATE,
} from '../../constants/commands.js';
import {
  EMBED_ACCENT_COLOR,
  EMBED_DESCRIPTION_MAX_LENGTH,
  EMBED_FIELD_VALUE_MAX_LENGTH,
  SELECT_OPTION_DESCRIPTION_MAX_LENGTH,
} from '../../constants/settings.js';
import { formatTemplate, formatText, truncateText } from '../../utils/format.js';

export const data = new SlashCommandBuilder()
  .setName(HELP_COMMAND_NAME)
  .setDescription(HELP_COMMAND_DESCRIPTION)
  .addStringOption((option) =>
    option
      .setName(HELP_COMMAND_OPTION_NAME)
      .setDescription(HELP_COMMAND_OPTION_DESCRIPTION)
      .setRequired(false),
  );

function getDefinitions(interaction) {
  const commands = interaction.client?.commands;
  const entries =
    typeof commands?.entries === 'function'
      ? [...commands.entries()]
      : Object.entries(commands ?? {});

  return entries
    .map(([, command]) => command?.data ?? command)
    .map((source) => (typeof source?.toJSON === 'function' ? source.toJSON() : source))
    .filter((definition) => typeof definition?.name === 'string' && definition.name !== '');
}

function getSubcommands(definition) {
  return (definition.options ?? []).filter(
    (option) => option.type === ApplicationCommandOptionType.Subcommand,
  );
}

function getArguments(definition) {
  const subcommands = getSubcommands(definition);

  if (subcommands.length > 0) {
    return `<${subcommands.map((option) => option.name).join('|')}>`;
  }

  return (definition.options ?? [])
    .map((option) => (option.required ? `<${option.name}>` : `[${option.name}]`))
    .join(' ');
}

function describeDefinition(definition) {
  const subcommands = getSubcommands(definition);
  const summary = `**/${definition.name}** — ${formatText(
    definition.description,
    EMBED_DESCRIPTION_MAX_LENGTH,
    HELP_FALLBACK_DESCRIPTION,
  )}`;

  if (subcommands.length === 0) {
    return summary;
  }

  const details = subcommands
    .map((option) =>
      formatTemplate(HELP_SUBCOMMAND_ITEM_TEMPLATE, {
        command: definition.name,
        subcommand: option.name,
        description: formatText(
          option.description,
          SELECT_OPTION_DESCRIPTION_MAX_LENGTH,
          HELP_FALLBACK_DESCRIPTION,
        ),
      }),
    )
    .join('\n');

  return `${summary}\n${details}`;
}

function buildOverviewEmbed(definitions) {
  const grouped = new Map(HELP_CATEGORY_ORDER.map((category) => [category, []]));

  for (const definition of definitions) {
    const category = HELP_COMMAND_CATEGORIES[definition.name] ?? 'utility';
    grouped.get(category)?.push(definition);
  }

  const embed = new EmbedBuilder()
    .setTitle(HELP_EMBED_TITLE)
    .setColor(EMBED_ACCENT_COLOR)
    .setFooter({
      text: formatTemplate(HELP_EMBED_FOOTER_TEMPLATE, { count: definitions.length }),
    });

  for (const category of HELP_CATEGORY_ORDER) {
    const commands = grouped.get(category) ?? [];
    if (commands.length === 0) {
      continue;
    }

    embed.addFields({
      name: HELP_CATEGORY_LABELS[category],
      value: truncateText(
        commands.map(describeDefinition).join('\n'),
        EMBED_FIELD_VALUE_MAX_LENGTH,
      ),
    });
  }

  return embed;
}

function addDetailField(embed, name, values) {
  if (values.length > 0) {
    embed.addFields({
      name,
      value: truncateText(values.join('\n'), EMBED_FIELD_VALUE_MAX_LENGTH),
    });
  }
}

function buildDetailsEmbed(definition) {
  const subcommands = getSubcommands(definition);
  const options = (definition.options ?? []).filter(
    (option) => option.type !== ApplicationCommandOptionType.Subcommand,
  );
  const argumentsText = getArguments(definition);
  const embed = new EmbedBuilder()
    .setTitle(formatTemplate(HELP_DETAILS_TITLE_TEMPLATE, { command: definition.name }))
    .setColor(EMBED_ACCENT_COLOR)
    .setDescription(
      truncateText(
        formatText(definition.description, EMBED_DESCRIPTION_MAX_LENGTH, HELP_FALLBACK_DESCRIPTION),
        EMBED_DESCRIPTION_MAX_LENGTH,
      ),
    )
    .addFields({
      name: HELP_DETAILS_CATEGORY_FIELD_NAME,
      value: HELP_CATEGORY_LABELS[HELP_COMMAND_CATEGORIES[definition.name] ?? 'utility'],
    });

  addDetailField(
    embed,
    HELP_DETAILS_SUBCOMMANDS_FIELD_NAME,
    subcommands.map((option) =>
      formatTemplate(HELP_SUBCOMMAND_ITEM_TEMPLATE, {
        command: definition.name,
        subcommand: option.name,
        description: formatText(
          option.description,
          SELECT_OPTION_DESCRIPTION_MAX_LENGTH,
          HELP_FALLBACK_DESCRIPTION,
        ),
      }),
    ),
  );
  addDetailField(
    embed,
    HELP_DETAILS_OPTIONS_FIELD_NAME,
    options.map((option) =>
      formatTemplate(HELP_OPTION_ITEM_TEMPLATE, {
        name: option.name,
        description: formatText(
          option.description,
          SELECT_OPTION_DESCRIPTION_MAX_LENGTH,
          HELP_FALLBACK_DESCRIPTION,
        ),
      }),
    ),
  );
  embed.addFields({
    name: HELP_DETAILS_USAGE_FIELD_NAME,
    value: argumentsText
      ? formatTemplate(HELP_DETAILS_USAGE_TEMPLATE, {
          command: definition.name,
          arguments: argumentsText,
        })
      : formatTemplate(HELP_COMMAND_USAGE_TEMPLATE, { command: definition.name }),
  });

  return embed;
}

async function replyWithEmbed(interaction, embed) {
  if (interaction.deferred || interaction.replied) {
    await interaction.editReply({ embeds: [embed] });
    return;
  }

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

function normalizeCommandName(value) {
  return String(value ?? '')
    .trim()
    .replace(/^\//, '')
    .toLowerCase();
}

export async function respond(interaction) {
  const definitions = getDefinitions(interaction);
  const requested = normalizeCommandName(interaction.options.getString(HELP_COMMAND_OPTION_NAME));

  if (requested === '') {
    await replyWithEmbed(interaction, buildOverviewEmbed(definitions));
    return;
  }

  const definition = definitions.find((entry) => normalizeCommandName(entry.name) === requested);

  if (!definition) {
    await interaction.reply({
      content: formatTemplate(HELP_UNKNOWN_COMMAND_TEMPLATE, { command: requested }),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await replyWithEmbed(interaction, buildDetailsEmbed(definition));
}
