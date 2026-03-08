/**
 * Cálculos de dano, hit detection, cooldowns
 * @module game/managers/CombatManager
 */
import { ATTACK_RANGE, ATTACK_COOLDOWN_MS } from '../../config/constants.js';
import { DAMAGE_MIN, DAMAGE_MAX } from '../../config/gameBalance.js';

export class CombatManager {
  processAttack(attacker, target, now = Date.now()) {
    if (now - (attacker.lastAttack || 0) < ATTACK_COOLDOWN_MS) return null;
    const dx = Math.abs(attacker.x - target.x);
    const dy = Math.abs(attacker.y - target.y);
    if (dx > ATTACK_RANGE || dy > ATTACK_RANGE) return null;

    const damage = Math.floor(Math.random() * (DAMAGE_MAX - DAMAGE_MIN + 1)) + DAMAGE_MIN;
    target.hp = Math.max(0, (target.hp ?? 30) - damage);
    attacker.lastAttack = now;

    return {
      damage,
      targetDead: target.hp <= 0,
      xpReward: target.xpReward ?? 5,
      goldReward: target.goldReward ?? 3
    };
  }
}
