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

// O Discord rejeita labels, descriptions, values e campos vazios, então todo
// texto enviado passa por aqui antes de chegar ao payload.
export function formatText(value, maxLength, fallback) {
  const text = String(value ?? '').trim() || fallback;

  return truncateText(text, maxLength).trim() || fallback;
}
