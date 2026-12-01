// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const { clearTimedEntries, isExpired, pruneExpiredEntries, selectLruKeys, sortByLastUsed } =
  await import('../src/storage/cache-policy.js');
const { setDataDirectory } = await import('../src/storage/database.js');
const cacheStorage = await import('../src/storage/cache.js');

let dataDirectory = null;

before(async () => {
  dataDirectory = await mkdtemp(path.join(tmpdir(), 'rasta-cache-'));
  setDataDirectory(dataDirectory);
});

after(async () => {
  setDataDirectory(null);
  await rm(dataDirectory, { recursive: true, force: true });
});

describe('cache policy', () => {
  it('considera expirado apenas registros com data passada', () => {
    assert.equal(isExpired({ expiresAt: 100 }, 150), true);
    assert.equal(isExpired({ expiresAt: 200 }, 150), false);
    assert.equal(isExpired({ expiresAt: null }, 150), false);
    assert.equal(isExpired(null), false);
  });

  it('remove entradas vencidas preservando as válidas', () => {
    const entries = {
      old: { value: 1, expiresAt: 10 },
      fresh: { value: 2, expiresAt: 1000 },
    };

    assert.deepEqual(Object.keys(pruneExpiredEntries(entries, 100)), ['fresh']);
  });

  it('devolve apenas os valores vivos', () => {
    const entries = { a: { value: { id: 'a' }, expiresAt: 1000 } };

    assert.deepEqual(clearTimedEntries(entries, 10), { a: { id: 'a' } });
  });

  it('ordena do menos recente para o mais recente', () => {
    const entries = {
      b: { value: 'b', lastUsedAt: 20 },
      a: { value: 'a', lastUsedAt: 10 },
      c: { value: 'c', lastUsedAt: 30 },
    };

    assert.deepEqual(
      sortByLastUsed(entries).map((entry) => entry.key),
      ['a', 'b', 'c'],
    );
  });

  it('seleciona as chaves menos usadas até caber no orçamento', () => {
    const entries = {
      a: { value: 4, lastUsedAt: 1 },
      b: { value: 4, lastUsedAt: 2 },
      c: { value: 4, lastUsedAt: 3 },
    };

    const removed = selectLruKeys(entries, { maxBytes: 8, sizeOf: (value) => value });

    assert.deepEqual(removed, ['a']);
  });

  it('não seleciona nada quando o orçamento é suficiente', () => {
    const entries = { a: { value: 1, lastUsedAt: 1 } };

    assert.deepEqual(selectLruKeys(entries, { maxBytes: 10, sizeOf: (value) => value }), []);
  });
});

describe('storage cache', () => {
  it('grava e lê valores por chave', async () => {
    await cacheStorage.set('metadata|youtube|a', { title: 'A' });

    assert.deepEqual(await cacheStorage.get('metadata|youtube|a'), { title: 'A' });
  });

  it('devolve null para chave inexistente', async () => {
    assert.equal(await cacheStorage.get('missing'), null);
  });

  it('remove chaves existentes e informa quando não havia nada', async () => {
    await cacheStorage.set('to-remove', 1);

    assert.equal(await cacheStorage.remove('to-remove'), true);
    assert.equal(await cacheStorage.remove('to-remove'), false);
    assert.equal(await cacheStorage.get('to-remove'), null);
  });

  it('descarta automaticamente registros com TTL vencido', async () => {
    await cacheStorage.set('short-lived', { value: 'x' }, { ttl: 1 });
    await cacheStorage.writeExpiring('expiring', 'payload', { ttl: 5 });

    await new Promise((resolve) => setTimeout(resolve, 30));

    assert.equal(await cacheStorage.get('short-lived'), null);
    assert.equal(await cacheStorage.get('expiring'), null);
  });

  it('readExpiring devolve o valor enquanto o TTL é válido', async () => {
    await cacheStorage.writeExpiring('valid', { songs: 3 }, { ttl: 60_000 });

    assert.deepEqual(await cacheStorage.readExpiring('valid'), { songs: 3 });
  });

  it('grava cada chave em um arquivo próprio dentro de data/cache', async () => {
    await cacheStorage.set('file-key', 'value');

    const directory = path.join(dataDirectory, 'cache');

    assert.equal(existsSync(directory), true);

    const [fileName] = await import('node:fs').then(({ readdirSync }) => readdirSync(directory));

    assert.match(fileName, /^[a-f0-9]{64}\.json$/);
    assert.equal(existsSync(path.join(directory, fileName)), true);
  });

  it('lê o formato persistido como JSON legível', async () => {
    await cacheStorage.set('readable', { answer: 42 });

    const contents = await readFile(
      path.join(dataDirectory, 'cache', `${cacheStorage.toCacheFile('readable')}.json`),
      'utf8',
    );
    const parsed = JSON.parse(contents);

    // Sem TTL, o registro não é persistido com validade (`expiresAt: null`); o
    // valor é gravado como veio.
    assert.deepEqual(parsed.entries.readable.value, { answer: 42 });
    assert.equal(parsed.entries.readable.expiresAt, null);
  });

  it('ignora arquivos de cache corrompidos e continua respondendo', async () => {
    await cacheStorage.set('corrupted', 1);

    await writeFile(
      path.join(dataDirectory, 'cache', `${cacheStorage.toCacheFile('corrupted')}.json`),
      '{ not json',
      'utf8',
    );

    // A leitura do registro corrompido falha de forma segura, sem exceção.
    assert.equal(await cacheStorage.get('corrupted'), null);
  });

  it('lista as chaves de todos os arquivos do cache', async () => {
    const keys = await cacheStorage.allKeys();

    assert.ok(keys.includes('readable'));
  });

  it('clear limpa apenas a chave informada', async () => {
    await cacheStorage.set('keep', 1);
    await cacheStorage.set('drop', 2);

    await cacheStorage.clear('drop');

    assert.equal(await cacheStorage.get('drop'), null);
    assert.equal(await cacheStorage.get('keep'), 1);
  });

  it('toCacheFile gera um hash estável e seguro para nome de arquivo', async () => {
    const first = cacheStorage.toCacheFile('../../etc/passwd');
    const second = cacheStorage.toCacheFile('../../etc/passwd');

    assert.equal(first, second);
    assert.match(first, /^[a-f0-9]{64}$/);
  });
});
