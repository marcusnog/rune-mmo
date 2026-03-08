/**
 * SpawnSystem - SpawnPoints with respawn timers
 */
export class SpawnSystem {
  constructor(mobManager, mapManager) {
    this.mobManager = mobManager;
    this.mapManager = mapManager;
    this.spawnPoints = [];
    this.deaths = new Map();
  }

  registerSpawn(mapId, tileX, tileY, mobType, maxCount = 3, respawnTime = 60) {
    this.spawnPoints.push({
      mapId, tileX, tileY, mobType, maxCount, respawnTime,
      spawned: 0
    });
  }

  onMobDeath(mobId, mapId, tileX, tileY, mobType, respawnTime) {
    this.deaths.set(mobId, { mapId, tileX, tileY, mobType, respawnTime, time: Date.now() });
  }

  update(now = Date.now()) {
    for (const [mobId, death] of this.deaths) {
      if (now - death.time >= death.respawnTime * 1000) {
        const map = this.mapManager.get(death.mapId);
        if (map) {
          const mob = this.mobManager.spawn(death.mapId, Math.floor(death.tileX / map.tileWidth), Math.floor(death.tileY / map.tileHeight), death.mobType, map);
          if (mob) {
            mob.respawned = true;
          }
        }
        this.deaths.delete(mobId);
      }
    }
  }
}
