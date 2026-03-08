/**
 * QuestSystem - accept, progress, turn-in quests
 */
import { QUESTS } from '../data/quests.js';

export class QuestSystem {
  constructor(db) {
    this.db = db;
  }

  getProgress(player) {
    return player.questProgress || {};
  }

  acceptQuest(player, questId) {
    const quest = QUESTS[questId];
    if (!quest || player.level < quest.level_required) return false;
    const progress = this.getProgress(player);
    if (progress[questId]) return false;

    progress[questId] = {
      objectives: quest.objectives.map(o => ({ ...o, current: 0 }))
    };
    player.questProgress = progress;
    return true;
  }

  updateKill(player, mobType) {
    const progress = this.getProgress(player);
    for (const [qid, qp] of Object.entries(progress)) {
      const quest = QUESTS[qid];
      if (!quest) continue;
      for (const obj of qp.objectives) {
        if (obj.type === 'kill' && obj.target === mobType && obj.current < obj.required) {
          obj.current++;
          return true;
        }
      }
    }
    return false;
  }

  canTurnIn(player, questId, npcId) {
    const quest = QUESTS[questId];
    if (!quest || quest.npcTurnIn !== npcId) return false;
    const qp = player.questProgress?.[questId];
    if (!qp) return false;
    return qp.objectives.every(o => o.current >= o.required);
  }

  turnIn(player, questId) {
    const quest = QUESTS[questId];
    const qp = player.questProgress?.[questId];
    if (!quest || !qp || !qp.objectives.every(o => o.current >= o.required)) return null;

    player.xp = (player.xp ?? 0) + (quest.rewards.xp ?? 0);
    player.gold = (player.gold ?? 0) + (quest.rewards.gold ?? 0);
    for (const it of quest.rewards.items || []) {
      const empty = player.inventory.findIndex(s => !s);
      if (empty >= 0) player.inventory[empty] = { id: it.itemId, name: it.itemId, count: it.amount, type: 'quest' };
    }
    delete player.questProgress[questId];
    return quest.rewards;
  }
}
