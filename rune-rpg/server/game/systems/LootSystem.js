/**
 * LootSystem - LootTable with roll(), called on mob death
 */
function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export class LootTable {
  constructor(rolls = []) {
    this.rolls = rolls;
  }

  roll() {
    return this.rolls
      .filter(r => Math.random() * 100 <= r.chance)
      .map(r => ({
        itemId: r.itemId,
        amount: random(r.min ?? 1, r.max ?? 1)
      }));
  }
}

export const MOB_LOOT = {
  slime: new LootTable([
    { itemId: 'gold', min: 1, max: 3, chance: 100 },
    { itemId: 'slime_gel', min: 1, max: 1, chance: 100 },
    { itemId: 'health_pot', min: 1, max: 1, chance: 10 }
  ]),
  goblin: new LootTable([
    { itemId: 'gold', min: 3, max: 8, chance: 100 },
    { itemId: 'rusty_dagger', min: 1, max: 1, chance: 30 },
    { itemId: 'health_pot', min: 1, max: 1, chance: 20 },
    { itemId: 'gold', min: 2, max: 5, chance: 50 }
  ]),
  elite_goblin: new LootTable([
    { itemId: 'gold', min: 20, max: 50, chance: 100 },
    { itemId: 'goblin_sword', min: 1, max: 1, chance: 15 }
  ])
};
