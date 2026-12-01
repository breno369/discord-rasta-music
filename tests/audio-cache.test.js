// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

const {
  getAudioCacheDirectory,
  getAudioCachePath,
  isAudioCacheable,
  maintainAudioCache,
  resolveCachedAudio,
} = await import('../src/download/audio-cache.js');
const { AUDIO_CACHE_MAX_BYTES, AUDIO_CACHE_TTL_MS } = await import('../src/constants/settings.js');

let dataDirectory = null;

before(async () => {
  dataDirectory = await mkdtemp(path.join(tmpdir(), 'rasta-audio-cache-'));
});

after(async () => {
  await rm(dataDirectory, { recursive: true, force: true });
});

async function createSource(name, content = 'audio-bytes') {
  const sourcePath = path.join(dataDirectory, 'sources', name);

  await mkdir(path.dirname(sourcePath), { recursive: true });
  await writeFile(sourcePath, content, 'utf8');

  return sourcePath;
}

describe('audio cache', () => {
  it('só considera elegíveis arquivos locais com URL', () => {
    assert.equal(isAudioCacheable({ source: 'local', url: '/tmp/a.mp3' }), true);
    assert.equal(isAudioCacheable({ source: 'youtube', url: 'https://youtube.com/x' }), false);
    assert.equal(isAudioCacheable({ source: 'local', url: '' }), false);
  });

  it('usa a pasta data/cache/audio e um nome derivado da URL', () => {
    assert.equal(getAudioCacheDirectory('/data'), path.join('/data', 'cache', 'audio'));
    assert.match(
      getAudioCachePath('/music/a.mp3', '/data'),
      /^\/data\/cache\/audio\/[a-f0-9]{64}\.audio$/,
    );
  });

  it('copia o arquivo na primeira leitura e reutiliza a cópia depois', async () => {
    const sourcePath = await createSource('first.mp3', 'primeira');
    const url = `file://${sourcePath}`;
    const song = { id: 'first', source: 'local', url };

    const first = await resolveCachedAudio(song, url, dataDirectory);

    assert.match(first, /^file:\/\//);
    assert.notEqual(first, url);
    assert.equal(await readFile(new URL(first), 'utf8'), 'primeira');

    const cachePath = getAudioCachePath(url, dataDirectory);

    await writeFile(sourcePath, 'alterado', 'utf8');

    const second = await resolveCachedAudio(song, url, dataDirectory);

    assert.equal(second, first);
    assert.equal(await readFile(cachePath, 'utf8'), 'primeira');
  });

  it('devolve o original quando a cópia falha', async () => {
    const missing = path.join(dataDirectory, 'sources', 'missing.mp3');
    const url = `file://${missing}`;

    assert.equal(
      await resolveCachedAudio({ id: 'missing', source: 'local', url }, url, dataDirectory),
      url,
    );
  });

  it('remove arquivos vencidos pelo TTL', async () => {
    const sourcePath = await createSource('expired.mp3');
    const url = `file://${sourcePath}`;

    await resolveCachedAudio({ id: 'expired', url }, url, dataDirectory);

    const cachePath = getAudioCachePath(url, dataDirectory);
    const past = new Date(Date.now() - AUDIO_CACHE_TTL_MS - 60_000);

    await utimes(cachePath, past, past);

    const expired = await maintainAudioCache(dataDirectory);

    assert.ok(expired >= 1);
    assert.equal(existsSync(cachePath), false);
  });

  it('remove os arquivos menos usados quando o diretório excede o tamanho máximo', async (t) => {
    // Diretório próprio: o orçamento é calculado sobre todos os arquivos do cache.
    const isolated = await mkdtemp(path.join(tmpdir(), 'rasta-audio-budget-'));
    const directory = getAudioCacheDirectory(isolated);
    const first = path.join(directory, 'aaa.audio');

    await mkdir(directory, { recursive: true });
    t.after(() => rm(isolated, { recursive: true, force: true }));
    const second = path.join(directory, 'bbb.audio');
    const chunkSize = Math.ceil(AUDIO_CACHE_MAX_BYTES / 2) + 1024;

    // Conteúdo aleatório (não esparso): cada arquivo passa de metade do orçamento,
    // então os dois juntos excedem o limite e o mais antigo é removido.
    await writeFile(first, randomBytes(chunkSize));
    await writeFile(second, randomBytes(chunkSize));

    const old = new Date(Date.now() - 1000);
    const now = new Date();

    await utimes(first, old, old);
    await utimes(second, now, now);
    await maintainAudioCache(isolated);

    assert.equal(existsSync(first), false);
    assert.equal(existsSync(second), true);
    assert.equal((await stat(second)).size > 0, true);
  });
});
