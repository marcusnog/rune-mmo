/**
 * Envia apenas diffs de estado - reduz bandwidth
 * Uso futuro: manter lastSentState por cliente, calcular diff
 * @module network/DeltaEncoder
 */
export class DeltaEncoder {
  constructor() {
    this.lastState = new Map();
  }

  computeDelta(clientId, newState) {
    const last = this.lastState.get(clientId) || {};
    const updated = [];
    const removed = [];
    for (const [id, obj] of Object.entries(newState)) {
      if (JSON.stringify(obj) !== JSON.stringify(last[id])) {
        updated.push({ id, ...obj });
      }
    }
    for (const id of Object.keys(last)) {
      if (!(id in newState)) removed.push(id);
    }
    this.lastState.set(clientId, newState);
    return { updated, removed };
  }

  reset(clientId) {
    this.lastState.delete(clientId);
  }
}
