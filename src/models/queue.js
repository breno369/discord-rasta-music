import { LOOP_MODES, MAX_QUEUE_SIZE } from '../constants/settings.js';

export class Queue {
  // Faixas já iniciadas: a última entrada é sempre a música atual. Antes da
  // primeira reprodução só existe `#pending`, a faixa selecionada por `next()`.
  #history = [];
  #pending = null;
  #upcoming = [];
  #loopMode = LOOP_MODES.OFF;

  add(song) {
    if (this.isFull()) {
      return this.size();
    }

    this.#upcoming.push(song);

    return this.size();
  }

  addMany(songs) {
    let added = 0;

    for (const song of songs) {
      if (this.isFull()) {
        break;
      }

      this.add(song);
      added += 1;
    }

    return added;
  }

  // A comparação é pela própria faixa: a mesma música pode estar na fila e no
  // histórico, e remover a posição não pode atingir a faixa atual.
  remove(song) {
    const index = this.#upcoming.indexOf(song);

    if (index < 0) {
      return false;
    }

    this.#upcoming.splice(index, 1);

    return true;
  }

  clear() {
    this.#history = [];
    this.#pending = null;
    this.#upcoming.length = 0;
  }

  clearUpcoming() {
    const removed = this.#upcoming.length;

    this.#upcoming.length = 0;

    return removed;
  }

  // A próxima faixa sai da lista de próximas e passa a ser a atual; a anterior
  // permanece no histórico, então avançar nunca duplica música nem descarta o
  // passado.
  next() {
    const nextSong = this.#upcoming.shift() ?? null;

    // A próxima vira pendente; quando ela começa a tocar, `remember` a promove a
    // faixa atual (topo do histórico) e encerra a pendência.
    // A faixa atual também deixou de ser pendência ao entrar no histórico.
    this.#pending = nextSong;

    return nextSong;
  }

  // O Player registra a faixa que começou a tocar; a repetição do loop não cria
  // uma nova entrada, preservando o histórico do `/previous`.
  remember(song) {
    if (!song) {
      return false;
    }

    // A faixa pendente vira a atual ao começar; a partir daí o histórico é a
    // única fonte da faixa atual (a repetição do loop não cria nova entrada).
    this.#pending = null;

    if (this.#history.at(-1) === song) {
      return false;
    }

    // Avançar depois de uma volta: a faixa que saiu do topo para as próximas não
    // é uma repetição e precisa voltar ao histórico ao começar de novo.
    this.#history.push(song);

    return true;
  }

  // A faixa atual volta para o topo das próximas (sem entrar no histórico) e a
  // anterior, retirada do histórico, passa a ser a atual.
  previous() {
    // A faixa atual sai do histórico, vira o topo das próximas e não é
    // registrada antes da reprodução: voltar deve manter o topo como anterior.
    const current = this.getCurrent();
    const previous = this.#history.at(-2) ?? null;

    if (!previous) {
      return null;
    }

    this.#history = this.#history.slice(0, -2);

    if (current !== null) {
      this.#upcoming.unshift(current);
    }

    this.#pending = previous;

    return previous;
  }

  shuffle() {
    for (let index = this.#upcoming.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [this.#upcoming[index], this.#upcoming[swapIndex]] = [
        this.#upcoming[swapIndex],
        this.#upcoming[index],
      ];
    }

    return this.getUpcoming();
  }

  // Posições base-0 na lista de próximas; a faixa movida assume o índice de
  // destino e as demais se deslocam.
  move(fromIndex, toIndex) {
    if (
      !Number.isInteger(fromIndex) ||
      !Number.isInteger(toIndex) ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= this.#upcoming.length ||
      toIndex >= this.#upcoming.length
    ) {
      return false;
    }

    if (fromIndex === toIndex) {
      return true;
    }

    const [song] = this.#upcoming.splice(fromIndex, 1);
    this.#upcoming.splice(toIndex, 0, song);

    return true;
  }

  size() {
    return this.#upcoming.length + (this.#current() === null ? 0 : 1);
  }

  isEmpty() {
    return this.#current() === null && this.#upcoming.length === 0;
  }

  isFull() {
    return this.size() >= MAX_QUEUE_SIZE;
  }

  getCurrent() {
    return this.#current();
  }

  // A faixa atual é a pendente (selecionada por `next()`/`previous()`) ou o topo
  // do histórico; voltar/avançar consome a pendência quando ela vira atual.
  #current() {
    return this.#pending ?? this.#history.at(-1) ?? null;
  }

  getUpcoming() {
    return [...this.#upcoming];
  }

  getHistory() {
    return [...this.#history];
  }

  // Visão somente leitura de toda a fila: faixa atual seguida das próximas.
  toArray() {
    const current = this.#current();

    return current === null ? [...this.#upcoming] : [current, ...this.#upcoming];
  }

  getLoopMode() {
    return this.#loopMode;
  }

  setLoopMode(mode) {
    this.#loopMode = mode;
  }
}
