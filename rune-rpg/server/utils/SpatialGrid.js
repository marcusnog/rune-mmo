/**
 * Grid espacial para queries de proximidade O(k)
 * @module utils/SpatialGrid
 */
export class SpatialGrid {
  constructor(cellSize = 64) {
    this.cellSize = cellSize;
    this.cells = new Map();
  }

  _key(x, y) {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    return `${cx},${cy}`;
  }

  insert(entity) {
    const key = this._key(entity.x, entity.y);
    if (!this.cells.has(key)) this.cells.set(key, new Set());
    this.cells.get(key).add(entity);
    entity._spatialKey = key;
  }

  remove(entity) {
    const key = entity._spatialKey;
    if (key && this.cells.has(key)) {
      this.cells.get(key).delete(entity);
      entity._spatialKey = null;
    }
  }

  update(entity, newX, newY) {
    const newKey = this._key(newX, newY);
    if (entity._spatialKey !== newKey) {
      this.remove(entity);
      entity.x = newX;
      entity.y = newY;
      if (!this.cells.has(newKey)) this.cells.set(newKey, new Set());
      this.cells.get(newKey).add(entity);
      entity._spatialKey = newKey;
    } else {
      entity.x = newX;
      entity.y = newY;
    }
  }

  getNearby(x, y, radius) {
    const minCX = Math.floor((x - radius) / this.cellSize);
    const maxCX = Math.floor((x + radius) / this.cellSize);
    const minCY = Math.floor((y - radius) / this.cellSize);
    const maxCY = Math.floor((y + radius) / this.cellSize);
    const result = [];
    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cy = minCY; cy <= maxCY; cy++) {
        const key = `${cx},${cy}`;
        const cell = this.cells.get(key);
        if (cell) {
          for (const e of cell) {
            const d = Math.hypot(e.x - x, e.y - y);
            if (d <= radius) result.push(e);
          }
        }
      }
    }
    return result;
  }

  clear() {
    this.cells.clear();
  }
}
