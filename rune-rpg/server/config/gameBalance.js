/**
 * Balanceamento do jogo - HP, dano, XP, drop rates
 * @module config/gameBalance
 */

export const MOB_REWARDS = {
  rat: { xp: 5, gold: 3 },
  bat: { xp: 8, gold: 5 },
  orc: { xp: 15, gold: 10 }
};

export const DEFAULT_MOB_HP = 30;
export const DAMAGE_MIN = 5;
export const DAMAGE_MAX = 20;

export const XP_BASE = 100;
export const XP_PER_LEVEL = 50;

export function xpToNextLevel(level) {
  return 100 + level * 50;
}
