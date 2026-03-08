/**
 * Gerencia ticks com frequências separadas
 * @module core/TickManager
 */
import { PHYSICS_RATE, AI_UPDATE_RATE, TICK_RATE } from '../config/constants.js';

export class TickManager {
  constructor(world) {
    this.world = world;
    this.lastPhysics = 0;
    this.lastAI = 0;
    this.lastSync = 0;
    this.physicsInterval = 1000 / PHYSICS_RATE;
    this.aiInterval = 1000 / AI_UPDATE_RATE;
    this.syncInterval = 1000 / TICK_RATE;
  }

  tick(now = Date.now()) {
    if (now - this.lastPhysics >= this.physicsInterval) {
      this.lastPhysics = now;
      this.world.physicsUpdate?.(now);
    }
    if (now - this.lastAI >= this.aiInterval) {
      this.lastAI = now;
      this.world.aiUpdate?.(now);
    }
    if (now - this.lastSync >= this.syncInterval) {
      this.lastSync = now;
      this.world.networkSync?.(now);
    }
  }
}
