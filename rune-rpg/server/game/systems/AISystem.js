/**
 * FSM básica para IA dos mobs - IDLE, PATROL, CHASE, ATTACK, FLEE, DEAD
 * @module game/systems/AISystem
 */
import { MOB_AGGRO_RANGE, ATTACK_RANGE } from '../../config/constants.js';

export const MobAIState = {
  IDLE: 'IDLE',
  PATROL: 'PATROL',
  CHASE: 'CHASE',
  ATTACK: 'ATTACK',
  FLEE: 'FLEE',
  DEAD: 'DEAD'
};

export class AISystem {
  constructor(mobManager) {
    this.mobManager = mobManager;
  }

  update(mobs, players, deltaMs) {
    for (const mob of mobs) {
      const state = mob.aiState || MobAIState.IDLE;
      if (state === MobAIState.DEAD) continue;
      if (mob.hp <= 0) {
        mob.aiState = MobAIState.DEAD;
        continue;
      }
      const nearest = this._nearestPlayer(mob, players);
      if (state === MobAIState.IDLE && nearest && this._dist(mob, nearest) < MOB_AGGRO_RANGE) {
        mob.aiState = MobAIState.CHASE;
        mob.targetId = nearest.id;
      } else if (state === MobAIState.CHASE && nearest && nearest.id === mob.targetId) {
        const d = this._dist(mob, nearest);
        if (d < ATTACK_RANGE) {
          mob.aiState = MobAIState.ATTACK;
        }
      } else if (state === MobAIState.CHASE && (!nearest || this._dist(mob, nearest) > MOB_AGGRO_RANGE * 1.5)) {
        mob.aiState = MobAIState.IDLE;
        mob.targetId = null;
      } else if (state === MobAIState.ATTACK) {
        if (!nearest || this._dist(mob, nearest) > ATTACK_RANGE) {
          mob.aiState = MobAIState.CHASE;
        }
      }
    }
  }

  _dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  _nearestPlayer(mob, players) {
    let best = null;
    let bestD = Infinity;
    for (const p of players) {
      if (p.currentMap !== mob.currentMap) continue;
      const d = this._dist(mob, p);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }
}
