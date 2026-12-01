// Os testes exercitam caminhos de falha de propósito: por padrão, sem logs e sem
// token real: nenhuma conexão com o Discord é feita.
process.env.LOG_LEVEL ??= 'fatal';
process.env.DISCORD_TOKEN ??= 'test-token';

import assert from 'node:assert/strict';

import { describe, it } from 'node:test';

const { Queue } = await import('../src/models/queue.js');
const { LOOP_MODES, MAX_QUEUE_SIZE } = await import('../src/constants/settings.js');

function song(id) {
  return { id };
}

function ids(songs) {
  return songs.map((entry) => entry.id);
}

function createQueue(count = 3) {
  const queue = new Queue();
  const songs = [];

  for (let index = 0; index < count; index += 1) {
    songs.push(song(`s${index}`));
    queue.add(songs[index]);
  }

  return { queue, songs };
}

describe('Queue.next', () => {
  it('promove a próxima faixa e mantém a anterior no histórico', () => {
    const { queue, songs } = createQueue();
    const [first, second, third] = songs;

    assert.equal(queue.next(), first);
    queue.remember(first);
    assert.equal(queue.next(), second);
    queue.remember(second);

    assert.deepEqual(ids(queue.getHistory()), ['s0', 's1']);
    assert.equal(queue.getCurrent(), second);
    assert.deepEqual(ids(queue.getUpcoming()), ['s2']);

    assert.equal(queue.next(), third);
    queue.remember(third);
    assert.deepEqual(ids(queue.getHistory()), ['s0', 's1', 's2']);
    assert.equal(queue.getCurrent(), third);
  });

  it('esvazia a fila quando não há próximas', () => {
    const { queue } = createQueue(1);

    queue.next();
    queue.remember(queue.getCurrent());

    assert.equal(queue.next(), null);
    assert.equal(queue.getCurrent()?.id, 's0');
    assert.equal(queue.getUpcoming().length, 0);
  });

  it('size conta a faixa atual e as próximas', () => {
    const { queue } = createQueue(3);

    assert.equal(queue.size(), 3);
    queue.next();
    queue.remember(queue.getCurrent());
    assert.equal(queue.size(), 3);
  });
});

describe('Queue.previous', () => {
  it('volta para a faixa anterior e recoloca a atual no topo das próximas', () => {
    const { queue } = createQueue();
    const first = queue.next();
    queue.remember(first);
    const second = queue.next();
    queue.remember(second);

    assert.equal(queue.previous(), first);

    assert.equal(queue.getCurrent(), first);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1', 's2']);
    assert.deepEqual(ids(queue.getHistory()), []);
  });

  it('devolve null quando não há histórico', () => {
    const { queue } = createQueue();

    assert.equal(queue.previous(), null);
    assert.equal(queue.getCurrent(), null);
  });

  it('alterna entre a atual e a anterior preservando o histórico', () => {
    const { queue } = createQueue(4);
    const first = queue.next();
    queue.remember(first);
    const second = queue.next();
    queue.remember(second);

    queue.previous();
    queue.remember(first);

    assert.equal(queue.getCurrent(), first);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1', 's2', 's3']);

    // Sem histórico restante, voltar novamente não tem para onde ir.
    assert.equal(queue.previous(), null);
    assert.equal(queue.getCurrent(), first);
  });
});

describe('Queue loop modes', () => {
  it('OFF consome a fila em ordem', () => {
    const { queue, songs } = createQueue();

    assert.equal(queue.getLoopMode(), LOOP_MODES.OFF);
    assert.equal(queue.next(), songs[0]);
    assert.equal(queue.next(), songs[1]);
    assert.equal(queue.next(), songs[2]);
    assert.equal(queue.next(), null);
  });

  it('SONG mantém a faixa atual e não cria entradas repetidas no histórico', () => {
    const { queue, songs } = createQueue(2);
    queue.setLoopMode(LOOP_MODES.SONG);

    queue.next();
    queue.remember(songs[0]);
    queue.remember(songs[0]);
    queue.remember(songs[0]);

    assert.equal(queue.getCurrent(), songs[0]);
    assert.deepEqual(ids(queue.getHistory()), ['s0']);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1']);
  });

  it('QUEUE recoloca a faixa tocada ao final da fila', () => {
    const { queue, songs } = createQueue(2);
    queue.setLoopMode(LOOP_MODES.QUEUE);

    queue.next();
    queue.remember(songs[0]);
    queue.add(queue.getCurrent());
    queue.next();
    queue.remember(songs[1]);

    assert.deepEqual(ids(queue.getUpcoming()), ['s0']);
    assert.equal(queue.getCurrent(), songs[1]);
    assert.deepEqual(ids(queue.getHistory()), ['s0', 's1']);
  });

  it('persiste o modo configurado', () => {
    const { queue } = createQueue();

    queue.setLoopMode(LOOP_MODES.QUEUE);

    assert.equal(queue.getLoopMode(), LOOP_MODES.QUEUE);
  });
});

describe('Queue.shuffle', () => {
  it('mantém exatamente as mesmas faixas nas próximas', () => {
    const { queue, songs } = createQueue(10);
    const before = ids(queue.getUpcoming());

    queue.shuffle();

    assert.deepEqual([...ids(queue.getUpcoming())].sort(), [...before].sort());
    assert.equal(queue.getUpcoming().length, before.length);
    assert.ok(songs.every((entry) => queue.getUpcoming().includes(entry)));
  });

  it('embaralha sem alterar o histórico', () => {
    const { queue } = createQueue(5);
    const first = queue.next();
    queue.remember(first);
    const history = ids(queue.getHistory());

    queue.shuffle();

    assert.deepEqual(ids(queue.getHistory()), history);
  });
});

describe('Queue.move', () => {
  it('move uma faixa para outra posição (índices base-0)', () => {
    const { queue } = createQueue(4);

    assert.equal(queue.move(0, 2), true);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1', 's2', 's0', 's3']);

    assert.equal(queue.move(3, 0), true);
    assert.deepEqual(ids(queue.getUpcoming()), ['s3', 's1', 's2', 's0']);
  });

  it('mantém a ordem quando origem e destino são iguais', () => {
    const { queue } = createQueue(3);

    assert.equal(queue.move(1, 1), true);
    assert.deepEqual(ids(queue.getUpcoming()), ['s0', 's1', 's2']);
  });

  it('rejeita índices fora da lista', () => {
    const { queue } = createQueue(2);

    assert.equal(queue.move(-1, 0), false);
    assert.equal(queue.move(0, 2), false);
    assert.equal(queue.move(0.5, 1), false);
    assert.equal(queue.move('0', 1), false);
  });
});

describe('Queue.unshift', () => {
  it('entra no topo das próximas, imediatamente após a faixa atual', () => {
    const { queue } = createQueue(3);
    const first = queue.next();
    queue.remember(first);

    queue.unshift(song('top'));

    assert.deepEqual(ids(queue.getUpcoming()), ['top', 's1', 's2']);
    assert.equal(queue.getCurrent(), first);
  });

  it('vira a faixa atual quando a fila estava vazia', () => {
    const queue = new Queue();

    queue.unshift(song('only'));

    assert.deepEqual(ids(queue.getUpcoming()), ['only']);
    assert.equal(queue.size(), 1);
  });

  it('respeita o limite da fila', () => {
    const queue = new Queue();

    for (let index = 0; index < MAX_QUEUE_SIZE; index += 1) {
      queue.add(song(`s${index}`));
    }

    assert.equal(queue.unshift(song('extra')), MAX_QUEUE_SIZE);
    assert.equal(queue.getUpcoming().length, MAX_QUEUE_SIZE);
    assert.equal(queue.getUpcoming().at(-1).id, `s${MAX_QUEUE_SIZE - 1}`);
  });
});

describe('Queue.skipTo', () => {
  it('descarta as próximas anteriores e deixa a alvo pendente (base-1 com a atual)', () => {
    const { queue } = createQueue(5);
    const first = queue.next();
    queue.remember(first);

    // Posições: 1 = atual (s0), 2 = s1, 3 = s2, 4 = s3, 5 = s4.
    assert.equal(queue.skipTo(3).id, 's2');
    assert.equal(queue.getCurrent().id, 's2');
    assert.deepEqual(ids(queue.getUpcoming()), ['s3', 's4']);
    assert.deepEqual(ids(queue.getHistory()), ['s0']);
  });

  it('escolher a posição 1 repete a faixa atual sem mexer nas próximas', () => {
    const { queue } = createQueue(3);
    const first = queue.next();
    queue.remember(first);

    assert.equal(queue.skipTo(1), first);
    assert.equal(queue.getCurrent(), first);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1', 's2']);
  });

  it('rejeita posições fora da fila ou sem faixa atual', () => {
    const empty = new Queue();

    assert.equal(empty.skipTo(2), null);

    const { queue } = createQueue(2);
    queue.next();

    assert.equal(queue.skipTo(0), null);
    assert.equal(queue.skipTo(4), null);
    assert.equal(queue.skipTo(1.5), null);
  });
});

describe('Queue.removeDuplicates', () => {
  it('remove repetidas pela URL e mantém a primeira ocorrência', () => {
    const queue = new Queue();
    const url = (id) => ({ id, url: `https://example.test/${id}` });

    queue.add(url('a'));
    queue.add(url('b'));
    queue.add(url('a'));
    queue.add(url('c'));
    queue.add({ ...url('b2'), url: 'https://example.test/b' });

    assert.equal(queue.removeDuplicates(), 2);
    assert.deepEqual(ids(queue.getUpcoming()), ['a', 'b', 'c']);
  });

  it('usa o id quando a faixa não tem URL', () => {
    const queue = new Queue();

    queue.add({ id: 'x' });
    queue.add({ id: 'y' });
    queue.add({ id: 'x' });

    assert.equal(queue.removeDuplicates(), 1);
    assert.deepEqual(ids(queue.getUpcoming()), ['x', 'y']);
  });

  it('não alcança a faixa atual nem o histórico', () => {
    // A faixa adicionada é uma nova entrada com a mesma URL da atual.
    const queue = new Queue();
    const current = { id: 's0', url: 'https://example.test/s0' };

    queue.add(current);
    queue.next();
    queue.remember(queue.getCurrent());
    // A repetida é das próximas; a URL igual à da atual não é removida daqui.
    queue.add({ id: 's1', url: 'https://example.test/s1' });
    queue.add({ id: 's1-again', url: 'https://example.test/s1' });

    assert.equal(queue.removeDuplicates(), 1);
    assert.equal(queue.getCurrent(), current);
    assert.deepEqual(ids(queue.getHistory()), ['s0']);
    assert.deepEqual(ids(queue.getUpcoming()), ['s1']);
    assert.equal(queue.removeDuplicates(), 0);
  });
});

describe('Queue.remove', () => {
  it('remove pela identidade da faixa, não pelo id', () => {
    const { queue, songs } = createQueue(2);
    const first = queue.next();
    queue.remember(first);

    // Mesmo id, outra instância: não pode atingir a faixa na fila.
    assert.equal(queue.remove({ id: 's1' }), false);
    assert.equal(queue.remove(songs[1]), true);
    assert.deepEqual(ids(queue.getUpcoming()), []);
    assert.equal(queue.getCurrent(), first);
  });
});

describe('Queue.clear', () => {
  it('limpa atual, próximas e histórico; o próximo add recomeça', () => {
    const { queue } = createQueue(3);
    const first = queue.next();
    queue.remember(first);

    queue.clear();

    assert.equal(queue.getCurrent(), null);
    assert.equal(queue.isEmpty(), true);
    assert.equal(queue.size(), 0);

    queue.add(song('x'));
    assert.equal(queue.next().id, 'x');
  });

  it('clearUpcoming mantém a faixa atual', () => {
    const { queue, songs } = createQueue(3);
    const first = queue.next();
    queue.remember(first);

    assert.equal(queue.clearUpcoming(), 2);
    assert.equal(queue.getCurrent(), songs[0]);
    assert.equal(queue.getUpcoming().length, 0);
  });
});
