import { createHash } from 'node:crypto';

// A chave é composta por partes normalizadas para que "#Foo " e "foo" não gerem
// entradas diferentes de metadados.
export function createCacheKey(parts) {
  return parts
    .map((part) => (part === null || part === undefined ? '' : String(part).trim().toLowerCase()))
    .join('|');
}

export function toFingerprint(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}
