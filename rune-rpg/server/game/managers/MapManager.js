/**
 * Mapas e dimensões
 * @module game/managers/MapManager
 */
export class MapManager {
  constructor() {
    this.maps = new Map();
  }

  init() {
    ['start', 'forest', 'dungeon'].forEach(id => {
      this.maps.set(id, {
        width: 20,
        height: 15,
        tileWidth: 32,
        tileHeight: 32,
        spawnX: 5,
        spawnY: 5
      });
    }
    );
  }

  get(mapId) {
    return this.maps.get(mapId);
  }
}
