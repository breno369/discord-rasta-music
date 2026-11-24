import { QUEUE_TITLE_MAX_LENGTH } from '../constants/settings.js';

export function formatTemplate(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}

export function truncateText(value, maxLength = QUEUE_TITLE_MAX_LENGTH) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 1)}…`;
}
