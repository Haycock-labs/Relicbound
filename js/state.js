/**
 * The game store. Screens read `store.state` and change it only through `store.update`,
 * which writes the result to storage and tells subscribers.
 */
export class Store {
  #state;
  #listeners = new Set();

  constructor(save, { persist = async () => {}, onError = () => {}, now = () => new Date() } = {}) {
    this.#state = save;
    this.persist = persist;
    this.onError = onError;
    this.now = now;
  }

  get state() { return this.#state; }

  /**
   * Runs `change` on a copy of the state. Return false from it to cancel.
   * The interface updates at once; the returned promise resolves when the write has finished.
   */
  async update(change) {
    const draft = structuredClone(this.#state);
    if (change(draft) === false) return false;
    draft.revision += 1;
    draft.updatedAt = this.now().toISOString();
    this.replace(draft);
    try {
      await this.persist(draft);
      return true;
    } catch (error) {
      this.onError(error);
      return false;
    }
  }

  /** Swaps in a whole save without writing it, for example one another tab has just stored. */
  replace(save) {
    this.#state = save;
    for (const listener of this.#listeners) listener(save);
  }

  subscribe(listener) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }
}
