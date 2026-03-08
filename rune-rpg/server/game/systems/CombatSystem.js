/**
 * CombatSystem - Damage formulas, hit/miss, crit, damage types, aggro
 */
import { SKILLS, SKILL_BY_SLOT } from '../data/skills.js';

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function randomVariance(value, percent = 0.1) {
  const delta = value * percent * (Math.random() * 2 - 1);
  return Math.round(value + delta);
}

export class CombatSystem {
  constructor() {
    this.aggroTables = new Map();
  }

  getAggro(mobId) {
    if (!this.aggroTables.has(mobId)) {
      this.aggroTables.set(mobId, new Map());
    }
    return this.aggroTables.get(mobId);
  }

  addAggro(mobId, playerId, amount) {
    const table = this.getAggro(mobId);
    table.set(playerId, (table.get(playerId) || 0) + amount);
  }

  getTopAggro(mobId) {
    const table = this.getAggro(mobId);
    let top = null;
    let topVal = 0;
    for (const [pid, val] of table) {
      if (val > topVal) {
        topVal = val;
        top = pid;
      }
    }
    return top;
  }

  clearAggro(mobId) {
    this.aggroTables.delete(mobId);
  }

  calcHitChance(attacker, defender) {
    const levelDiff = (attacker.level ?? 1) - (defender.level ?? 1);
    return clamp(85 + levelDiff * 5, 5, 95);
  }

  calcBaseDamage(attacker, defender) {
    const atk = attacker.attack ?? 10;
    const def = defender.defense ?? 0;
    return Math.max(1, atk - def);
  }

  calcCritChance(attacker) {
    const dex = attacker.dexterity ?? 10;
    return dex * 0.5;
  }

  processAttack(attacker, target, now = Date.now()) {
    const hitChance = this.calcHitChance(attacker, target);
    if (Math.random() * 100 > hitChance) {
      return { miss: true, damage: 0 };
    }

    let baseDamage = this.calcBaseDamage(attacker, target);
    const critChance = this.calcCritChance(attacker);
    const isCrit = Math.random() * 100 < critChance;
    let finalDamage = isCrit ? baseDamage * 1.8 : baseDamage;
    finalDamage = Math.max(1, randomVariance(finalDamage));
    finalDamage = Math.floor(finalDamage);

    target.hp = Math.max(0, (target.hp ?? 30) - finalDamage);
    attacker.lastAttack = now;

    if (target.id && attacker.id) {
      this.addAggro(target.id, attacker.id, finalDamage);
    }

    return {
      miss: false,
      damage: finalDamage,
      isCrit,
      damageType: 'PHYSICAL',
      targetDead: target.hp <= 0
    };
  }

  processSkill(attacker, target, skillId, now = Date.now()) {
    const skill = SKILLS[skillId] || SKILLS.basic_attack;
    const lastUse = attacker.skillCooldowns?.[skillId] ?? 0;
    if (now - lastUse < skill.cooldownMs) return null;

    const mana = attacker.mana ?? 50;
    if (mana < (skill.manaCost || 0)) return null;

    const dx = Math.abs(attacker.x - target.x);
    const dy = Math.abs(attacker.y - target.y);
    const dist = Math.hypot(dx, dy);
    if (skill.range > 0 && dist > skill.range) return null;

    if (!attacker.skillCooldowns) attacker.skillCooldowns = {};
    attacker.skillCooldowns[skillId] = now;

    attacker.mana = Math.max(0, mana - (skill.manaCost || 0));

    let result = { damage: 0, heal: 0, targetDead: false, effects: [] };

    if (skill.healPercent) {
      const heal = Math.floor((attacker.maxHp ?? 100) * skill.healPercent);
      attacker.hp = Math.min(attacker.maxHp ?? 100, (attacker.hp ?? 100) + heal);
      result.heal = heal;
      result.damageType = 'HEALING';
    } else if (skill.damageMultiplier > 0) {
      const base = this.calcBaseDamage(attacker, target);
      let dmg = Math.floor(base * skill.damageMultiplier);
      dmg = Math.max(1, randomVariance(dmg));
      target.hp = Math.max(0, (target.hp ?? 30) - dmg);
      result.damage = dmg;
      result.targetDead = target.hp <= 0;
      result.damageType = skill.damageType || 'PHYSICAL';
      if (target.id && attacker.id) this.addAggro(target.id, attacker.id, dmg);
    }

    return result;
  }
}
