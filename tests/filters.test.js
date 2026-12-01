// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { describe, it } from 'node:test';

const {
  applyVolume,
  buildFfmpegFilterChain,
  getAudioFilterChain,
  getAudioFilters,
  isValidAudioFilter,
  normalizeAudioFilter,
  normalizePlaybackSpeed,
} = await import('../src/audio/filters.js');
const { AUDIO_FILTER_CHOICES } = await import('../src/constants/commands.js');
const { clampVolume, toScalarVolume } = await import('../src/audio/volume.js');
const {
  AUDIO_FILTER_PRESETS,
  AUDIO_FILTERS,
  DEFAULT_AUDIO_FILTER,
  MAX_VOLUME,
  MIN_VOLUME,
  NEUTRAL_VOLUME_SCALAR,
} = await import('../src/constants/settings.js');

function createResource() {
  const calls = [];

  return {
    calls,
    volume: {
      setVolumeLogarithmic(value) {
        calls.push(value);
      },
    },
  };
}

describe('audio filters', () => {
  it('expõe todos os presets e um preset vazio para OFF', () => {
    assert.deepEqual(getAudioFilters(), Object.keys(AUDIO_FILTER_PRESETS));
    assert.ok(getAudioFilters().includes(AUDIO_FILTERS.BASSBOOST));
    assert.equal(getAudioFilterChain(AUDIO_FILTERS.OFF), '');
  });

  it('reconhece apenas presets declarados', () => {
    assert.equal(isValidAudioFilter(AUDIO_FILTERS.NIGHTCORE), true);
    assert.equal(isValidAudioFilter('reverb'), false);
    assert.equal(isValidAudioFilter(undefined), false);
  });

  it('normaliza um preset desconhecido para OFF', () => {
    assert.equal(normalizeAudioFilter('reverb'), DEFAULT_AUDIO_FILTER);
    assert.equal(normalizeAudioFilter(AUDIO_FILTERS.VAPORWAVE), AUDIO_FILTERS.VAPORWAVE);
  });

  it('compõe a cadeia do FFmpeg com volume neutro quando não há preset', () => {
    assert.equal(buildFfmpegFilterChain(AUDIO_FILTERS.OFF), `volume=${NEUTRAL_VOLUME_SCALAR}`);
    assert.equal(
      buildFfmpegFilterChain(undefined, NEUTRAL_VOLUME_SCALAR),
      `volume=${NEUTRAL_VOLUME_SCALAR}`,
    );
  });

  it('prefixa a cadeia do FFmpeg com o preset ativo', () => {
    assert.equal(
      buildFfmpegFilterChain(AUDIO_FILTERS.BASSBOOST, 1),
      'bass=g=15,dynaudnorm=f=200,volume=1',
    );
    assert.equal(
      buildFfmpegFilterChain(AUDIO_FILTERS.EIGHT_D, 0.5),
      'apulsator=hz=0.09,volume=0.5',
    );
  });

  it('não duplica o volume quando o preset já contém filtros', () => {
    const chain = buildFfmpegFilterChain(AUDIO_FILTERS.NIGHTCORE);

    assert.equal(chain.match(/volume=/g)?.length, 1);
  });

  it('inclui os presets extras e velocidade no catálogo', () => {
    for (const filter of [
      AUDIO_FILTERS.KARAOKE,
      AUDIO_FILTERS.LOFI,
      AUDIO_FILTERS.SLOWMODE,
      AUDIO_FILTERS.CHIPMUNK,
      AUDIO_FILTERS.EARRAPE,
      AUDIO_FILTERS.SPEED,
    ]) {
      assert.equal(isValidAudioFilter(filter), true, filter);
      assert.ok(getAudioFilters().includes(filter), filter);
    }

    // Todo preset escolhível precisa estar no cardápio do /filter.
    assert.deepEqual(
      new Set(AUDIO_FILTER_CHOICES.map((choice) => choice.value)),
      new Set(getAudioFilters()),
    );
  });

  it('anexa o atempo da velocidade depois do preset', () => {
    assert.equal(
      buildFfmpegFilterChain(AUDIO_FILTERS.LOFI, 1, 1.5),
      'highpass=f=200,lowpass=f=3000,volume=0.8,atempo=1.5,volume=1',
    );
    assert.equal(buildFfmpegFilterChain(AUDIO_FILTERS.OFF, 1, 0.5), 'atempo=0.5,volume=1');
    assert.equal(buildFfmpegFilterChain(AUDIO_FILTERS.OFF, 1, 1), 'volume=1');
    assert.equal(buildFfmpegFilterChain(AUDIO_FILTERS.OFF, 1, 3), 'volume=1');
    assert.equal(buildFfmpegFilterChain(AUDIO_FILTERS.OFF, 1, Number.NaN), 'volume=1');
  });

  it('normaliza a velocidade para o intervalo 0.5–2.0', () => {
    assert.equal(normalizePlaybackSpeed(1.25), 1.25);
    assert.equal(normalizePlaybackSpeed(0.4), 1);
    assert.equal(normalizePlaybackSpeed(2.1), 1);
    assert.equal(normalizePlaybackSpeed('nope'), 1);
  });
});

describe('volume', () => {
  it('limita o volume ao intervalo permitido', () => {
    assert.equal(clampVolume(-5), MIN_VOLUME);
    assert.equal(clampVolume(150), MAX_VOLUME);
    assert.equal(clampVolume(42.7), 42);
  });

  it('converte o nível em escala logarítmica 0..1', () => {
    assert.equal(toScalarVolume(MIN_VOLUME), 0);
    assert.equal(toScalarVolume(MAX_VOLUME), 1);
    assert.equal(toScalarVolume(50), 0.5);
  });

  it('aplica o volume no recurso quando ele suporta inline volume', () => {
    const resource = createResource();

    assert.equal(applyVolume(resource, 100), true);
    assert.deepEqual(resource.calls, [1]);
    assert.equal(applyVolume({}, 50), false);
    assert.equal(applyVolume(null, 50), false);
  });
});
