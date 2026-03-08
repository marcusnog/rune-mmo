/**
 * MobManager - Spawn and manage mobs (slime, goblin, elite_goblin)
 */
import { nextMob } from '../../utils/IdGenerator.js';
import { MOBS } from '../data/mobs.js';

export class MobManager {
  constructor() {
    this.mobs = new Map();
  }

  spawn(mapId, tileX, tileY, type = 'slime', map) {
    if (!map) return null;
    const def = MOBS[type] || MOBS.slime;
    const id = nextMob();
    const goldRange = def.goldMin !== undefined ? [def.goldMin, def.goldMax] : [1, 5];
    const mob = {
      id,
      type,
      x: tileX * map.tileWidth + map.tileWidth / 2,
      y: tileY * map.tileHeight + map.tileHeight / 2,
      spawnTileX: tileX,
      spawnTileY: tileY,
      hp: def.hp,
      maxHp: def.hp,
      currentMap: mapId,
      xpReward: def.xp,
      goldReward: goldRange[0] === goldRange[1] ? goldRange[0] : Math.floor(Math.random() * (goldRange[1] - goldRange[0] + 1)) + goldRange[0],
      defense: def.defense ?? 0,
      damageMin: def.damageMin ?? 1,
      damageMax: def.damageMax ?? 5,
      aggroRange: def.aggroRange ?? 120,
      attackRange: def.attackRange ?? 32,
      attackIntervalMs: def.attackIntervalMs ?? 1200,
      isElite: def.isElite ?? false,
      level: 1
    };
    this.mobs.set(id, mob);
    return mob;
  }

  get(id) {
    return this.mobs.get(id);
  }

  remove(id) {
    const m = this.mobs.get(id);
    this.mobs.delete(id);
    return m;
  }

  getInMap(mapId) {
    return Array.from(this.mobs.values()).filter(m => m.currentMap === mapId);
  }

  getAll() {
    return Array.from(this.mobs.values());
  }
}
