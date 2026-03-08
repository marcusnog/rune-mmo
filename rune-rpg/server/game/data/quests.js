/**
 * Quest definitions
 */
export const QUESTS = {
  quest_goblins: {
    id: 'quest_goblins',
    name: 'The Goblin Threat',
    npcGiver: 'guard_captain',
    npcTurnIn: 'guard_captain',
    description: 'Defeat 10 Goblins attacking the village.',
    objectives: [{ type: 'kill', target: 'goblin', required: 10, current: 0 }],
    rewards: { xp: 500, gold: 50, items: [{ itemId: 'rusty_dagger', amount: 1 }] },
    level_required: 1,
    dialogue: {
      offer: 'Adventurer, we need urgent help! Goblins are attacking from the north. Defeat 10 of them!',
      accepted: 'Excellent! Find them north of the village.',
      progress: 'How goes it? Have you defeated the goblins?',
      complete: 'Incredible! You saved our village!'
    }
  }
};
