// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';

const { DEFAULT_IDLE_TIMEOUT_MS, DEFAULT_VOLUME } = await import('../src/constants/settings.js');
const { deleteGuildFile, listCollectionFiles, readGuildFile, setDataDirectory, writeGuildFile } =
  await import('../src/storage/database.js');
const playlistsStorage = await import('../src/storage/playlists.js');
const settingsStorage = await import('../src/storage/settings.js');

let dataDirectory = null;

before(async () => {
  dataDirectory = await mkdtemp(path.join(tmpdir(), 'rasta-storage-'));
  setDataDirectory(dataDirectory);
});

after(async () => {
  setDataDirectory(null);
  await rm(dataDirectory, { recursive: true, force: true });
});

describe('database', () => {
  beforeEach(async () => {
    await deleteGuildFile('store-test', 'guild-1');
  });

  it('devolve o fallback quando o arquivo não existe', async () => {
    assert.deepEqual(await readGuildFile('store-test', 'guild-1', []), []);
    assert.equal(await readGuildFile('store-test', 'guild-1', null), null);
  });

  it('grava e relê o valor em JSON', async () => {
    await writeGuildFile('store-test', 'guild-1', { value: 7 });

    assert.deepEqual(await readGuildFile('store-test', 'guild-1', null), { value: 7 });

    const raw = await readFile(path.join(dataDirectory, 'store-test', 'guild-1.json'), 'utf8');

    assert.match(raw, /"value": 7/);
  });

  it('isolamento entre guilds: cada guild tem o próprio arquivo', async () => {
    await writeGuildFile('store-test', 'guild-1', 1);
    await writeGuildFile('store-test', 'guild-2', 2);

    assert.equal(await readGuildFile('store-test', 'guild-1', null), 1);
    assert.equal(await readGuildFile('store-test', 'guild-2', null), 2);

    await deleteGuildFile('store-test', 'guild-2');
    assert.equal(await readGuildFile('store-test', 'guild-2', null), null);
    assert.equal(await readGuildFile('store-test', 'guild-1', null), 1);
  });

  it('serializa escritas concorrentes na mesma chave', async () => {
    await Promise.all([
      writeGuildFile('store-test', 'guild-1', { order: 1 }),
      writeGuildFile('store-test', 'guild-1', { order: 2 }),
      writeGuildFile('store-test', 'guild-1', { order: 3 }),
    ]);

    assert.deepEqual(await readGuildFile('store-test', 'guild-1', null), { order: 3 });
  });

  it('propaga erro de JSON inválido e registra no logger', async () => {
    await writeFile(path.join(dataDirectory, 'store-test', 'broken.json'), 'invalid', 'utf8');

    await assert.rejects(() => readGuildFile('store-test', 'broken', null));

    await deleteGuildFile('store-test', 'broken');
  });

  it('lista os arquivos de uma coleção existente', async () => {
    await writeGuildFile('store-test', 'guild-1', true);

    const files = await listCollectionFiles('store-test');

    assert.ok(files.includes('guild-1.json'));
  });

  it('lista vazio quando a coleção não existe', async () => {
    assert.deepEqual(await listCollectionFiles('missing-collection'), []);
  });
});

describe('playlists storage', () => {
  const guildId = 'guild-playlists';

  beforeEach(async () => {
    await playlistsStorage.remove(guildId);
  });

  it('começa com a lista vazia', async () => {
    assert.deepEqual(await playlistsStorage.loadAll(guildId), []);
  });

  it('grava e recupera a lista de playlists', async () => {
    await playlistsStorage.saveAll(guildId, [{ name: 'favoritas', songs: [] }]);

    assert.deepEqual(await playlistsStorage.loadAll(guildId), [{ name: 'favoritas', songs: [] }]);
  });

  it('normaliza valores que não são listas', async () => {
    await writeGuildFile('playlists', guildId, { not: 'a list' });

    assert.deepEqual(await playlistsStorage.loadAll(guildId), []);

    await playlistsStorage.saveAll(guildId, { not: 'a list' });
    assert.deepEqual(await playlistsStorage.loadAll(guildId), []);
  });

  it('remove o arquivo da guild', async () => {
    await playlistsStorage.saveAll(guildId, [{ name: 'x' }]);
    await playlistsStorage.remove(guildId);

    assert.deepEqual(await playlistsStorage.loadAll(guildId), []);
  });
});

describe('settings storage', () => {
  const guildId = 'guild-settings';
  const defaults = {
    defaultVolume: DEFAULT_VOLUME,
    idleTimeoutMs: DEFAULT_IDLE_TIMEOUT_MS,
    twentyFourSeven: false,
    autoplay: false,
    announceNowPlaying: true,
    allowedTextChannelIds: [],
  };

  beforeEach(async () => {
    await settingsStorage.remove(guildId);
  });

  it('usa os valores padrão quando não há nada salvo', async () => {
    assert.deepEqual(await settingsStorage.load(guildId), defaults);
  });

  it('ignora valores inválidos do arquivo', async () => {
    await writeGuildFile('settings', guildId, {
      defaultVolume: 'alto',
      idleTimeoutMs: 1.5,
      twentyFourSeven: 'sim',
      autoplay: 1,
      announceNowPlaying: null,
      allowedTextChannelIds: ['ok', '', 7, 'ok'],
    });

    assert.deepEqual(await settingsStorage.load(guildId), {
      ...defaults,
      allowedTextChannelIds: ['ok'],
    });
  });

  it('atualiza apenas os campos informados', async () => {
    await settingsStorage.update(guildId, { defaultVolume: 60 });

    assert.deepEqual(await settingsStorage.load(guildId), { ...defaults, defaultVolume: 60 });

    const updated = await settingsStorage.update(guildId, { idleTimeoutMs: 60_000 });

    assert.deepEqual(updated, { ...defaults, defaultVolume: 60, idleTimeoutMs: 60_000 });
  });

  it('persiste as configurações no arquivo da guild', async () => {
    await settingsStorage.save(guildId, {
      defaultVolume: 30,
      idleTimeoutMs: 90_000,
      twentyFourSeven: true,
      autoplay: true,
      announceNowPlaying: false,
      allowedTextChannelIds: ['channel-1'],
    });

    const stored = await readGuildFile('settings', guildId, null);

    assert.deepEqual(stored, {
      defaultVolume: 30,
      idleTimeoutMs: 90_000,
      twentyFourSeven: true,
      autoplay: true,
      announceNowPlaying: false,
      allowedTextChannelIds: ['channel-1'],
    });
  });
});
