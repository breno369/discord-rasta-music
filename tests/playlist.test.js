// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';

const { Song } = await import('../src/models/song.js');
const playlistService = await import('../src/services/playlist-service.js');
const historyService = await import('../src/services/history-service.js');
const { setDataDirectory } = await import('../src/storage/database.js');
const { ERROR_CODES, MAX_PLAYLIST_SONGS } = await import('../src/constants/settings.js');

let dataDirectory = null;
const guildId = 'guild-playlists';

before(async () => {
  dataDirectory = await mkdtemp(path.join(tmpdir(), 'rasta-playlists-'));
  setDataDirectory(dataDirectory);
});

after(async () => {
  setDataDirectory(null);
  await rm(dataDirectory, { recursive: true, force: true });
});

beforeEach(async () => {
  await playlistService.deletePlaylist(guildId, 'favoritas').catch(() => undefined);
});

function song(id) {
  return new Song({
    id,
    title: `Música ${id}`,
    author: 'Autor',
    duration: 180,
    url: `https://example.com/${id}`,
    source: 'youtube',
  });
}

function ids(playlist) {
  return playlist.songs.map((entry) => entry.id);
}

describe('playlist-service', () => {
  it('cria playlist vazia e impede nomes duplicados', async () => {
    const created = await playlistService.create(guildId, 'favoritas', 'user-1');

    assert.equal(created.name, 'favoritas');
    assert.deepEqual(created.songs, []);

    await assert.rejects(
      () => playlistService.create(guildId, 'Favoritas'),
      (error) => error.code === ERROR_CODES.PLAYLIST_ALREADY_EXISTS,
    );
  });

  it('saveFromQueue cria a playlist quando ela não existe', async () => {
    const result = await playlistService.saveFromQueue(
      guildId,
      'favoritas',
      [song('a'), song('b')],
      { createdBy: 'user-1' },
    );

    assert.equal(result.added, 2);
    assert.equal(result.overwritten, false);
    assert.deepEqual(ids(result.playlist), ['a', 'b']);
    assert.equal(result.playlist.createdBy, 'user-1');
  });

  it('saveFromQueue anexa faixas quando overwrite é falso', async () => {
    await playlistService.saveFromQueue(guildId, 'favoritas', [song('a')]);

    const result = await playlistService.saveFromQueue(
      guildId,
      'favoritas',
      [song('a'), song('b')],
      { overwrite: false },
    );

    assert.equal(result.overwritten, false);
    assert.equal(result.added, 2);
    assert.deepEqual(ids(result.playlist), ['a', 'a', 'b']);
  });

  it('saveFromQueue substitui o conteúdo quando overwrite é verdadeiro', async () => {
    await playlistService.saveFromQueue(guildId, 'favoritas', [song('a'), song('b')]);

    const result = await playlistService.saveFromQueue(guildId, 'favoritas', [song('c')], {
      overwrite: true,
    });

    assert.equal(result.overwritten, true);
    assert.equal(result.added, 1);
    assert.deepEqual(ids(result.playlist), ['c']);
  });

  it('saveFromQueue rejeita fila vazia com EMPTY_QUEUE', async () => {
    await assert.rejects(
      () => playlistService.saveFromQueue(guildId, 'favoritas', []),
      (error) => error.code === ERROR_CODES.QUEUE_EMPTY,
    );
  });

  it('saveFromQueue respeita o limite máximo da playlist', async () => {
    const full = Array.from({ length: MAX_PLAYLIST_SONGS }, (_, index) => song(`s${index}`));

    await playlistService.saveFromQueue(guildId, 'favoritas', full);

    await assert.rejects(
      () => playlistService.saveFromQueue(guildId, 'favoritas', [song('extra')]),
      (error) => error.code === ERROR_CODES.PLAYLIST_FULL,
    );

    const overwritten = await playlistService.saveFromQueue(guildId, 'favoritas', [song('only')], {
      overwrite: true,
    });

    assert.deepEqual(ids(overwritten.playlist), ['only']);
  });

  it('saveFromQueue valida o nome da playlist', async () => {
    await assert.rejects(
      () => playlistService.saveFromQueue(guildId, '   ', [song('a')]),
      (error) => error.code === ERROR_CODES.INVALID_PLAYLIST_NAME,
    );
  });

  it('adiciona e remove músicas preservando o índice base-1', async () => {
    await playlistService.create(guildId, 'favoritas');
    await playlistService.addSong(guildId, 'favoritas', song('a'));
    await playlistService.addSong(guildId, 'favoritas', song('b'));

    const removed = await playlistService.removeSong(guildId, 'favoritas', 1);

    assert.equal(removed.song.id, 'a');
    assert.deepEqual(ids(removed.playlist), ['b']);
  });

  it('renomeia a playlist', async () => {
    await playlistService.create(guildId, 'favoritas');
    const renamed = await playlistService.rename(guildId, 'favoritas', 'top');

    assert.equal(renamed.name, 'top');
    await playlistService.deletePlaylist(guildId, 'top');
  });
});

describe('history-service', () => {
  it('registra a faixa com a data de reprodução e limita o histórico', async () => {
    const playedAt = new Date('2026-01-01T10:00:00.000Z');

    await historyService.clear(guildId);
    await historyService.add(guildId, song('a'), 2, { playedAt });
    await historyService.add(guildId, song('b'), 2, { playedAt });
    await historyService.add(guildId, song('c'), 2, { playedAt });

    const history = await historyService.get(guildId, 2);

    assert.deepEqual(
      history.map((entry) => entry.id),
      ['c', 'b'],
    );
    assert.equal(history[0].addedAt, playedAt.toISOString());
  });

  it('ignora entradas sem guild ou sem música', async () => {
    assert.deepEqual(await historyService.add(null, song('a')), []);
    assert.deepEqual(await historyService.add(guildId, null), []);
  });
});
