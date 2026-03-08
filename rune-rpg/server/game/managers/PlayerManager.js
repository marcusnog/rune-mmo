/**
 * CRUD de jogadores conectados
 * @module game/managers/PlayerManager
 */
export class PlayerManager {
  constructor() {
    this.players = new Map();
  }

  add(socketId, player) {
    this.players.set(socketId, player);
    return player;
  }

  get(socketId) {
    return this.players.get(socketId);
  }

  remove(socketId) {
    const p = this.players.get(socketId);
    this.players.delete(socketId);
    return p;
  }

  updatePosition(socketId, x, y, direction) {
    const p = this.players.get(socketId);
    if (p) {
      p.x = x;
      p.y = y;
      p.direction = direction || p.direction;
      return true;
    }
    return false;
  }

  getAll() {
    return Array.from(this.players.values());
  }

  getInMap(mapId) {
    return this.getAll().filter(p => p.currentMap === mapId);
  }

  getCount() {
    return this.players.size;
  }
}
