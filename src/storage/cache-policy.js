export function isExpired(entry, now = Date.now()) {
  return typeof entry?.expiresAt === 'number' && entry.expiresAt <= now;
}

export function pruneExpiredEntries(entries, now = Date.now()) {
  return Object.fromEntries(
    Object.entries(entries ?? {}).filter(([, entry]) => !isExpired(entry, now)),
  );
}

// Remove o campo temporal de cada registro, devolvendo apenas os valores vivos.
export function clearTimedEntries(entries, now = Date.now()) {
  return Object.fromEntries(
    Object.entries(pruneExpiredEntries(entries, now)).map(([key, entry]) => [key, entry.value]),
  );
}

export function sortByLastUsed(entries) {
  return Object.entries(entries ?? {})
    .sort(([, left], [, right]) => (left.lastUsedAt ?? 0) - (right.lastUsedAt ?? 0))
    .map(([key, entry]) => ({ key, ...entry }));
}

// Percorre os registros do menos usado para o mais usado e devolve as chaves que
// precisam sair para que a soma de tamanhos fique dentro do orçamento.
export function selectLruKeys(entries, { maxBytes, sizeOf }) {
  const ordered = sortByLastUsed(entries);
  let total = ordered.reduce((sum, entry) => sum + sizeOf(entry.value), 0);
  const removed = [];

  for (const entry of ordered) {
    if (total <= maxBytes) {
      break;
    }

    total -= sizeOf(entry.value);
    removed.push(entry.key);
  }

  return removed;
}
