/**
 * Warrior starter skills - 6 abilities
 */
export const SKILLS = {
  basic_attack: {
    id: 'basic_attack',
    name: 'Basic Attack',
    slot: 1,
    key: '1',
    damageMultiplier: 1,
    cooldownMs: 1500,
    manaCost: 0,
    damageType: 'PHYSICAL',
    range: 64,
    effects: []
  },
  power_strike: {
    id: 'power_strike',
    name: 'Power Strike',
    slot: 2,
    key: '2',
    damageMultiplier: 2.5,
    cooldownMs: 8000,
    manaCost: 20,
    damageType: 'PHYSICAL',
    range: 64,
    effects: [{ type: 'knockback', value: 64 }]
  },
  war_cry: {
    id: 'war_cry',
    name: 'War Cry',
    slot: 3,
    key: '3',
    damageMultiplier: 0,
    cooldownMs: 30000,
    manaCost: 15,
    damageType: null,
    range: 200,
    effects: [{ type: 'buff', id: 'war_cry', damageBonus: 0.3, durationMs: 10000 }],
    isAoE: true
  },
  shield_block: {
    id: 'shield_block',
    name: 'Shield Block',
    slot: 4,
    key: '4',
    damageMultiplier: 0,
    cooldownMs: 20000,
    manaCost: 25,
    damageType: null,
    range: 0,
    effects: [{ type: 'buff', id: 'shield_block', damageReduction: 0.5, durationMs: 4000 }]
  },
  minor_heal: {
    id: 'minor_heal',
    name: 'Minor Heal',
    slot: 5,
    key: '5',
    healPercent: 0.3,
    cooldownMs: 15000,
    manaCost: 30,
    range: 0,
    damageType: 'HEALING'
  },
  charge: {
    id: 'charge',
    name: 'Charge',
    slot: 6,
    key: '6',
    damageMultiplier: 1.2,
    cooldownMs: 12000,
    manaCost: 10,
    damageType: 'PHYSICAL',
    range: 200,
    effects: [{ type: 'dash', distance: 200, durationMs: 300 }]
  }
};

export const SKILL_BY_SLOT = {
  1: 'basic_attack', 2: 'power_strike', 3: 'war_cry',
  4: 'shield_block', 5: 'minor_heal', 6: 'charge'
};
