/**
 * Divide o mundo em chunks para carregar/descarregar áreas
 * @module game/world/ChunkManager
 */
import { CHUNK_SIZE, TILE_SIZE } from '../../config/constants.js';

export class ChunkManager {
  constructor(mapWidth, mapHeight) {
    this.mapWidth = mapWidth;
    this.mapHeight = mapHeight;
    this.chunkWidth = Math.ceil(mapWidth / CHUNK_SIZE);
    this.chunkHeight = Math.ceil(mapHeight / CHUNK_SIZE);
    this.loadedChunks = new Set();
  }

  getChunkId(tileX, tileY) {
    const cx = Math.floor(tileX / CHUNK_SIZE);
    const cy = Math.floor(tileY / CHUNK_SIZE);
    return `${cx},${cy}`;
  }

  getChunksForPosition(worldX, worldY) {
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    const chunkId = this.getChunkId(tileX, tileY);
    const [cx, cy] = chunkId.split(',').map(Number);
    const ids = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const ncx = cx + dx;
        const ncy = cy + dy;
        if (ncx >= 0 && ncx < this.chunkWidth && ncy >= 0 && ncy < this.chunkHeight) {
          ids.push(`${ncx},${ncy}`);
        }
      }
    }
    return ids;
  }

  loadChunks(chunkIds) {
    chunkIds.forEach(id => this.loadedChunks.add(id));
  }

  unloadChunks(keepIds) {
    const keep = new Set(keepIds);
    for (const id of this.loadedChunks) {
      if (!keep.has(id)) this.loadedChunks.delete(id);
    }
  }
}
