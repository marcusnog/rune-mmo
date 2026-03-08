/**
 * Estado global do cliente - store reativo simples
 * GameScene e HUDScene leem do mesmo store
 * @module store/GameStore
 */
export class GameStore {
  #state = {
    player: {},
    entities: new Map(),
    ui: {},
    selectedTarget: null,
    currentMapId: 'start'
  };
  #listeners = new Map();

  get(key) {
    return this.#state[key];
  }

  set(key, value) {
    this.#state[key] = value;
    this.#notify(key);
  }

  getState() {
    return this.#state;
  }

  subscribe(key, fn) {
    if (!this.#listeners.has(key)) this.#listeners.set(key, new Set());
    this.#listeners.get(key).add(fn);
    return () => this.#listeners.get(key)?.delete(fn);
  }

  unsubscribe(key, fn) {
    this.#listeners.get(key)?.delete(fn);
  }

  #notify(key) {
    this.#listeners.get(key)?.forEach(fn => {
      try {
        fn(this.#state[key]);
      } catch (e) {
        console.error('[GameStore]', key, e);
      }
    });
  }
}
