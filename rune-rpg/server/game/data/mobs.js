/**
 * Mob definitions: slime, goblin, elite_goblin
 */
export const MOBS = {
  slime: {
    type: 'slime',
    hp: 30,
    damageMin: 3,
    damageMax: 6,
    defense: 0,
    speed: 60,
    xp: 10,
    goldMin: 1,
    goldMax: 3,
    aggroRange: 120,
    attackRange: 32,
    attackIntervalMs: 1200
  },
  goblin: {
    type: 'goblin',
    hp: 60,
    damageMin: 8,
    damageMax: 14,
    defense: 3,
    speed: 90,
    xp: 25,
    goldMin: 3,
    goldMax: 8,
    aggroRange: 180,
    attackRange: 40,
    attackIntervalMs: 1200
  },
  elite_goblin: {
    type: 'elite_goblin',
    hp: 200,
    damageMin: 18,
    damageMax: 25,
    defense: 8,
    speed: 90,
    xp: 100,
    goldMin: 0,
    goldMax: 0,
    aggroRange: 200,
    attackRange: 40,
    attackIntervalMs: 1500,
    isElite: true
  }
};
