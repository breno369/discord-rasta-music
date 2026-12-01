// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { describe, it } from 'node:test';

const { buildProgressBar, formatDuration, formatSeekTime, parseSeekTime, roundSeconds } =
  await import('../src/utils/time.js');
const { PROGRESS_BAR_LENGTH } = await import('../src/constants/settings.js');

describe('parseSeekTime', () => {
  it('aceita segundos puros', () => {
    assert.equal(parseSeekTime('90'), 90);
    assert.equal(parseSeekTime(' 0 '), 0);
    assert.equal(parseSeekTime(42), 42);
  });

  it('aceita mm:ss', () => {
    assert.equal(parseSeekTime('1:30'), 90);
    assert.equal(parseSeekTime('0:05'), 5);
    assert.equal(parseSeekTime('12:00'), 720);
  });

  it('aceita hh:mm:ss', () => {
    assert.equal(parseSeekTime('01:00:15'), 3615);
    assert.equal(parseSeekTime('2:03:04'), 7384);
  });

  it('rejeita entradas que não são tempo válido', () => {
    for (const value of [
      '',
      '   ',
      'abc',
      '1:xx',
      '1:2:3:4',
      '-5',
      '1.5',
      '1::2',
      null,
      undefined,
    ]) {
      assert.equal(parseSeekTime(value), null, String(value));
    }

    assert.equal(parseSeekTime(-1), null);
    assert.equal(parseSeekTime(1.5), null);
  });
});

describe('formatSeekTime', () => {
  it('mostra mm:ss abaixo de uma hora e hh:mm:ss acima', () => {
    assert.equal(formatSeekTime(90), '1:30');
    assert.equal(formatSeekTime(0), '0:00');
    assert.equal(formatSeekTime(3615), '1:00:15');
    assert.equal(formatSeekTime(-3), '0:00');
  });

  it('formatDuration continua em minutos corridos', () => {
    assert.equal(formatDuration(3615), '60:15');
  });
});

describe('buildProgressBar', () => {
  it('coloca o marcador na fração percorrida', () => {
    const bar = buildProgressBar(0, 200);

    assert.equal(bar.length, PROGRESS_BAR_LENGTH + 1);
    assert.ok(bar.startsWith('🔘'));
  });

  it('termina no marcador antes do fim da barra', () => {
    const bar = buildProgressBar(200_000, 200);

    assert.equal(bar.indexOf('🔘'), PROGRESS_BAR_LENGTH - 1);
  });

  it('limita a posição à duração', () => {
    assert.equal(buildProgressBar(500_000, 100), buildProgressBar(100_000, 100));
  });

  it('fica no início quando a duração é desconhecida', () => {
    assert.ok(buildProgressBar(30_000, 0).startsWith('🔘'));
  });
});

describe('roundSeconds', () => {
  it('arredonda com as casas pedidas', () => {
    assert.equal(roundSeconds(1.234, 2), 1.23);
    assert.equal(roundSeconds(45.6789, 3), 45.679);
    assert.equal(roundSeconds(12.6), 13);
  });
});
