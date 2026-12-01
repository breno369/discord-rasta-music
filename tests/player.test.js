// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { PassThrough } from 'node:stream';
import { registerHooks } from 'node:module';
import { after, describe, it } from 'node:test';

// `@discordjs/voice` exige conexão real: os testes usam um AudioPlayer mínimo que
// reproduz as transições de `stateChange` usadas pelo Player.
const voiceStub = `
import { EventEmitter } from 'node:events';
export const AudioPlayerStatus = { Idle: 'idle', Buffering: 'buffering', Playing: 'playing', Paused: 'paused', AutoPaused: 'autopaused' };
export const VoiceConnectionStatus = { Ready: 'ready', Destroyed: 'destroyed' };
export const StreamType = { OggOpus: 'ogg/opus' };
export class AudioPlayer extends EventEmitter {
  constructor() {
    super();
    this.state = { status: AudioPlayerStatus.Idle };
    (globalThis.__audioPlayers ??= []).push(this);
  }
  play() { this.#set(AudioPlayerStatus.Playing); }
  pause() { this.#set(AudioPlayerStatus.Paused); }
  unpause() { this.#set(AudioPlayerStatus.Playing); }
  stop(force) {
    if (force && this.state.status !== AudioPlayerStatus.Idle) this.#set(AudioPlayerStatus.Idle);
  }
  finish() { this.#set(AudioPlayerStatus.Idle); }
  #set(status) {
    const previous = this.state.status;
    this.state = { status };
    this.emit('stateChange', { status: previous }, { status });
  }
}
export function createAudioPlayer() { return new AudioPlayer(); }
export function createAudioResource(stream) { return { playStream: stream, volume: { setVolumeLogarithmic() {} } }; }
export function joinVoiceChannel() {
  const connection = new EventEmitter();
  connection.state = { status: 'ready' };
  connection.destroy = () => {};
  connection.subscribe = () => ({ unsubscribe() {} });
  return connection;
}
export async function entersState() { return undefined; }
`;

// O wrapper FFmpeg também é substituído: aqui o stream é um PassThrough puro,
// então nenhum processo filho é criado pelos testes.
const ffmpegStub = `
import { PassThrough } from 'node:stream';
export function createFfmpegStream() { return new PassThrough(); }
`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@discordjs/voice') {
      return { url: `data:text/javascript,${encodeURIComponent(voiceStub)}`, shortCircuit: true };
    }
    if (specifier === '../utils/ffmpeg.js') {
      return { url: `data:text/javascript,${encodeURIComponent(ffmpegStub)}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { Player } = await import('../src/audio/player.js');
const { PLAYER_EVENTS, PLAYER_STATES, AUDIO_FILTERS } =
  await import('../src/constants/settings.js');
const { joinVoiceChannel } = await import('@discordjs/voice');
const { storeConnection, removeConnection } = await import('../src/voice/state.js');

let guildCounter = 0;
const settle = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

function song(id) {
  return { id };
}

function createPlayer({ resolveStream } = {}) {
  const guildId = `guild-${guildCounter++}`;

  storeConnection(guildId, joinVoiceChannel(), 'voice', null);

  const player = new Player({
    guildId,
    resolveStream:
      resolveStream ?? (async (entry) => ({ song: entry, audioInput: new PassThrough() })),
    onExpire: () => {},
    idleTimeoutMs: 50,
  });

  return { player, guildId };
}

function track(player) {
  const events = [];

  for (const name of Object.values(PLAYER_EVENTS)) {
    player.on(name, (payload) => events.push({ name, songId: payload.song?.id ?? null }));
  }

  return events;
}

async function startWith(player, songIds) {
  const queue = player.getQueue();

  songIds.forEach((id) => queue.add(song(id)));
  queue.next();
  await player.play(queue.getCurrent(), new PassThrough());

  return queue;
}

after(() => {
  for (let index = 0; index < guildCounter; index += 1) {
    removeConnection(`guild-${index}`);
  }
});

describe('Player states', () => {
  it('inicia IDLE e emite SONG_STARTED ao entrar em PLAYING', async () => {
    const { player } = createPlayer();
    const events = track(player);

    assert.equal(player.getState(), PLAYER_STATES.IDLE);
    assert.equal(player.isPlaying(), false);

    await startWith(player, ['a']);

    assert.equal(player.getState(), PLAYER_STATES.PLAYING);
    assert.equal(player.isPlaying(), true);
    assert.equal(player.isBusy(), true);
    assert.equal(player.getCurrentSong().id, 'a');
    assert.deepEqual(events, [{ name: PLAYER_EVENTS.SONG_STARTED, songId: 'a' }]);

    player.destroy();
  });

  it('pause e resume alternam PAUSED e PLAYING', async () => {
    const { player } = createPlayer();

    await startWith(player, ['a']);
    player.pause();
    assert.equal(player.getState(), PLAYER_STATES.PAUSED);

    player.resume();
    assert.equal(player.getState(), PLAYER_STATES.PLAYING);

    player.destroy();
  });

  it('rejeita pause em estado inválido', () => {
    const { player } = createPlayer();

    assert.throws(() => player.pause(), /expected state/);

    player.destroy();
  });

  it('stop encerra a reprodução, limpa a fila e vai para STOPPED', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a', 'b']);
    player.stop();

    assert.equal(player.getState(), PLAYER_STATES.STOPPED);
    assert.equal(player.getCurrentSong(), null);
    assert.deepEqual(
      events.map((event) => event.name),
      [PLAYER_EVENTS.SONG_STARTED, PLAYER_EVENTS.SONG_FINISHED],
    );

    player.destroy();
  });

  it('destroy vai para DESTROYED e emite PLAYER_DESTROYED uma única vez', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a']);
    player.destroy();
    player.destroy();

    assert.equal(player.getState(), PLAYER_STATES.DESTROYED);
    assert.equal(player.isBusy(), false);
    assert.equal(events.filter((event) => event.name === PLAYER_EVENTS.PLAYER_DESTROYED).length, 1);
  });

  it('play sem música ou sem stream falha explicitamente', async () => {
    const { player } = createPlayer();

    await assert.rejects(() => player.play(null, new PassThrough()), /no current song/i);
    await assert.rejects(() => player.play(song('a'), null), /audio stream/i);

    player.destroy();
  });
});

describe('Player playback transitions', () => {
  it('avança para a próxima faixa quando a atual termina', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a', 'b']);
    globalThis.__audioPlayers.at(-1).finish();
    await settle(150);

    assert.equal(player.getCurrentSong().id, 'b');
    assert.equal(player.getState(), PLAYER_STATES.PLAYING);
    assert.deepEqual(
      events.map((event) => `${event.name}:${event.songId}`),
      ['SONG_STARTED:a', 'SONG_FINISHED:a', 'SONG_STARTED:b'],
    );

    player.destroy();
  });

  it('anuncia QUEUE_EMPTY quando a fila acaba e depois PLAYER_DESTROYED', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a']);
    globalThis.__audioPlayers.at(-1).finish();
    await settle(400);

    assert.deepEqual(
      events.map((event) => event.name),
      [PLAYER_EVENTS.SONG_STARTED, PLAYER_EVENTS.SONG_FINISHED, PLAYER_EVENTS.QUEUE_EMPTY],
    );

    player.destroy();
    assert.equal(events.at(-1).name, PLAYER_EVENTS.PLAYER_DESTROYED);
  });

  it('skip encerra a faixa atual e toca a próxima', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a', 'b']);
    player.skip();
    await settle(150);

    assert.equal(player.getCurrentSong().id, 'b');
    assert.ok(events.some((event) => event.name === PLAYER_EVENTS.SONG_FINISHED));
    assert.equal(
      events.filter((event) => event.name === PLAYER_EVENTS.SONG_STARTED).at(-1).songId,
      'b',
    );

    player.destroy();
  });
});

describe('Player filters', () => {
  it('começa em OFF e passa a expor o preset aplicado', async () => {
    const { player } = createPlayer();

    assert.equal(player.getFilter(), AUDIO_FILTERS.OFF);

    await startWith(player, ['a']);
    player.setFilter(AUDIO_FILTERS.BASSBOOST);

    assert.equal(player.getFilter(), AUDIO_FILTERS.BASSBOOST);

    player.setFilter('not-a-filter');
    assert.equal(player.getFilter(), AUDIO_FILTERS.OFF);

    player.destroy();
  });

  it('aplica preset e velocidade juntos, mantendo a música atual', async () => {
    const { player } = createPlayer();
    const events = track(player);

    await startWith(player, ['a', 'b']);
    const applied = player.setFilter(AUDIO_FILTERS.KARAOKE, { speed: 1.5 });

    assert.deepEqual(applied, { filter: AUDIO_FILTERS.KARAOKE, speed: 1.5 });
    assert.equal(player.getSpeed(), 1.5);
    await settle(150);

    assert.equal(player.getCurrentSong().id, 'a');
    assert.equal(events.filter((event) => event.name === PLAYER_EVENTS.SONG_FINISHED).length, 0);

    player.destroy();
  });
});

describe('Player seek', () => {
  it('move a posição para o tempo pedido e recomeça a leitura no ponto', async () => {
    const { player } = createPlayer();

    await startWith(player, ['a', 'b']);
    assert.equal(player.getPlaybackPositionMs(), 0);

    assert.equal(player.seek(90), true);
    await settle(150);

    assert.equal(player.getCurrentSong().id, 'a');
    assert.equal(player.getPlaybackPositionMs(), 90000);
    assert.equal(player.getState(), PLAYER_STATES.PLAYING);

    player.destroy();
  });

  it('acumula o áudio consumido desde o seek', async () => {
    const { player } = createPlayer();

    await startWith(player, ['a']);
    player.seek(30);
    await settle(150);

    // read() devolve 0 no stub: a posição fica no ponto do seek.
    assert.equal(player.getPlaybackPositionMs(), 30000);
    assert.equal(player.getPlaybackPositionMs(), 30000);

    player.destroy();
  });

  it('rejeita tempos inválidos e o seek sem música', () => {
    const { player } = createPlayer();

    assert.equal(player.seek(-5), false);
    assert.equal(player.seek(Number.NaN), false);
    assert.equal(player.seek(10), false);

    player.destroy();
  });

  it('replay descarta o seek e recarrega a faixa atual do começo', async () => {
    const { player } = createPlayer();

    await startWith(player, ['a', 'b']);
    player.seek(45);
    await settle(150);

    const replayed = player.replay();

    assert.equal(replayed.id, 'a');
    assert.equal(player.getCurrentSong().id, 'a');
    assert.equal(player.getPlaybackPositionMs(), 0);

    player.destroy();
  });
});

describe('Player volume', () => {
  it('limita o volume entre os extremos configurados', async () => {
    const { player } = createPlayer();

    assert.equal(player.setVolume(150), 100);
    assert.equal(player.setVolume(-10), 0);
    assert.equal(player.setVolume(42.9), 42);
    assert.equal(player.getVolume(), 42);

    player.destroy();
  });
});
