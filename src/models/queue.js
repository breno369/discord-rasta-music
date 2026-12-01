import { LOOP_MODES, MAX_QUEUE_SIZE } from '../constants/settings.js';

export class Queue {
  #current = null;
  #upcoming = [];
  #history = [];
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

  remove(song) {
    const index = this.#upcoming.findIndex((entry) => entry.id === song.id);

    if (index < 0) {
      return false;
    }

    this.#upcoming.splice(index, 1);

    return true;
  }

  clear() {
    this.#current = null;
    this.#upcoming.length = 0;
    this.#history.length = 0;
  }

  clearUpcoming() {
    const removed = this.#upcoming.length;

    this.#upcoming.length = 0;

    return removed;
  }

  next() {
    if (this.#current !== null) {
      this.#history.push(this.#current);
    }

    this.#current = this.#upcoming.shift() ?? null;

    return this.#current;
  }

  previous() {
    const previous = this.#history.pop();

    if (!previous) {
      return null;
    }

    if (this.#current !== null) {
      this.#upcoming.unshift(this.#current);
    }

    this.#current = previous;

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

  move(fromIndex, toIndex) {
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= this.#upcoming.length ||
      toIndex >= this.#upcoming.length
    ) {
      return false;
    }

    const [song] = this.#upcoming.splice(fromIndex, 1);
    this.#upcoming.splice(toIndex, 0, song);

    return true;
  }

  size() {
    return this.#upcoming.length + (this.#current === null ? 0 : 1);
  }

  isEmpty() {
    return this.#current === null && this.#upcoming.length === 0;
  }

  isFull() {
    return this.size() >= MAX_QUEUE_SIZE;
  }

  getCurrent() {
    return this.#current;
  }

  getUpcoming() {
    return [...this.#upcoming];
  }

  getHistory() {
    return [...this.#history];
  }

  getLoopMode() {
    return this.#loopMode;
  }

  setLoopMode(mode) {
    this.#loopMode = mode;
  }
}
