/**
 * World - Game coordinator with CombatSystem, LootSystem
 */
import { EventBus } from '../core/EventBus.js';
import { PlayerManager } from './managers/PlayerManager.js';
import { MobManager } from './managers/MobManager.js';
import { ItemManager } from './managers/ItemManager.js';
import { MapManager } from './managers/MapManager.js';
import { CombatSystem } from './systems/CombatSystem.js';
import { MOB_LOOT } from './systems/LootSystem.js';
import { QuestSystem } from './systems/QuestSystem.js';
import { QUESTS } from './data/quests.js';
import { AISystem } from './systems/AISystem.js';
import { SKILL_BY_SLOT } from './data/skills.js';
import { SpatialGrid } from '../utils/SpatialGrid.js';
import { xpToNextLevel } from '../config/gameBalance.js';
import { CHUNK_SIZE, ATTACK_COOLDOWN_MS } from '../config/constants.js';

const PLAYER_STATS = {
  guerreiro: { attack: 15, defense: 8, dexterity: 10 },
  mago: { attack: 8, defense: 4, dexterity: 14 },
  ladino: { attack: 12, defense: 5, dexterity: 18 },
  clerigo: { attack: 10, defense: 7, dexterity: 12 }
};

export class GameWorld {
  constructor(io, db) {
    this.io = io;
    this.db = db;
    this.eventBus = new EventBus();
    this.players = new PlayerManager();
    this.mobs = new MobManager();
    this.items = new ItemManager();
    this.map = new MapManager();
    this.combatSystem = new CombatSystem();
    this.questSystem = new QuestSystem(db);
    this.aiSystem = new AISystem(this.mobs);
    this.spatialGrid = new SpatialGrid(CHUNK_SIZE);
  }

  initialize() {
    this.map.init();
    this.spawnMob('start', 7, 7, 'slime');
    this.spawnMob('start', 11, 9, 'slime');
    this.spawnMob('start', 8, 5, 'goblin');
    this.spawnMob('forest', 8, 6, 'slime');
    this.spawnMob('forest', 10, 8, 'goblin');
    this.spawnMob('dungeon', 15, 10, 'goblin');
    this.spawnMob('dungeon', 12, 8, 'elite_goblin');
  }

  spawnMob(mapId, tileX, tileY, type = 'slime') {
    const m = this.map.get(mapId);
    if (!m) return null;
    const mob = this.mobs.spawn(mapId, tileX, tileY, type, m);
    if (mob) this.spatialGrid.insert(mob);
    return mob;
  }

  static xpToNextLevel(level) {
    return xpToNextLevel(level);
  }

  getPlayerCount() {
    return this.players.getCount();
  }

  playerJoin(socket, data = {}) {
    const mapId = data.mapId || 'start';
    const map = this.map.get(mapId) || this.map.get('start');

    let player;
    if (data.characterId && socket.user?.userId) {
      const char = this.db.prepare(
        'SELECT id, name, race, class, sprite_key, hp, max_hp, mana, max_mana, inventory_json, map_id, x, y, level, xp, gold FROM characters WHERE id = ? AND user_id = ?'
      ).get(data.characterId, socket.user.userId);
      if (!char) {
        socket.emit('player:error', { message: 'Personagem não encontrado' });
        return;
      }
      const charMapId = char.map_id || 'start';
      const charMap = this.map.get(charMapId) || map;
      const level = char.level ?? 1;
      const xp = char.xp ?? 0;
      const gold = char.gold ?? 100;
      const stats = PLAYER_STATS[char.class] || PLAYER_STATS.guerreiro;
      player = {
        id: socket.id,
        characterId: char.id,
        name: char.name,
        spriteKey: char.sprite_key || 'player-sheet',
        x: char.x ?? (charMap.spawnX * charMap.tileWidth + 16),
        y: char.y ?? (charMap.spawnY * charMap.tileHeight + 16),
        direction: 'down',
        hp: char.hp,
        maxHp: char.max_hp,
        mana: char.mana,
        maxMana: char.max_mana,
        inventory: JSON.parse(char.inventory_json || '[]'),
        currentMap: charMapId,
        level,
        xp,
        gold,
        xpToNextLevel: xpToNextLevel(level),
        lastAttack: 0,
        targetId: null,
        attack: stats.attack,
        defense: stats.defense,
        dexterity: stats.dexterity,
        skillCooldowns: {}
      };
    } else {
      const stats = PLAYER_STATS.guerreiro;
      player = {
        id: socket.id,
        characterId: null,
        name: data.name || `Player_${socket.id.slice(0, 6)}`,
        spriteKey: 'player-sheet',
        x: map.spawnX * map.tileWidth + 16,
        y: map.spawnY * map.tileHeight + 16,
        direction: 'down',
        hp: 100,
        maxHp: 100,
        mana: 50,
        maxMana: 50,
        inventory: [],
        currentMap: mapId,
        level: 1,
        xp: 0,
        gold: 100,
        xpToNextLevel: 150,
        lastAttack: 0,
        targetId: null,
        attack: stats.attack,
        defense: stats.defense,
        dexterity: stats.dexterity,
        skillCooldowns: {}
      };
    }

    this.players.add(socket.id, player);
    socket.join(`map:${player.currentMap}`);
    this.spatialGrid.insert(player);

    socket.emit('player:joined', player);
    socket.to(`map:${player.currentMap}`).emit('player:spawn', player);

    const playersInMap = this.players.getInMap(player.currentMap).filter(p => p.id !== socket.id);
    socket.emit('players:list', playersInMap);
    this.emitQuestProgress(socket.id, player);
  }

  saveCharacter(player) {
    if (!player.characterId || !this.db) return;
    const level = player.level ?? 1;
    const xp = player.xp ?? 0;
    const gold = player.gold ?? 100;
    const questProgress = JSON.stringify(player.questProgress || {});
    this.db.prepare(
      'UPDATE characters SET hp=?, mana=?, inventory_json=?, quest_progress_json=?, map_id=?, x=?, y=?, level=?, xp=?, gold=? WHERE id=?'
    ).run(player.hp, player.mana, JSON.stringify(player.inventory), questProgress, player.currentMap, player.x, player.y, level, xp, gold, player.characterId);
  }

  playerLeave(socketId) {
    const player = this.players.get(socketId);
    if (player) {
      this.spatialGrid.remove(player);
      this.saveCharacter(player);
      this.io.to(`map:${player.currentMap}`).emit('player:despawn', { id: socketId });
      this.players.remove(socketId);
    }
  }

  playerMove(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { x, y, direction } = data;
    const map = this.map.get(player.currentMap);
    if (!map) return;

    const tileX = Math.floor(x / map.tileWidth);
    const tileY = Math.floor(y / map.tileHeight);

    if (tileX >= 0 && tileX < map.width && tileY >= 0 && tileY < map.height) {
      this.spatialGrid.update(player, x, y);
      player.x = x;
      player.y = y;
      player.direction = direction || player.direction;

      this.io.to(`map:${player.currentMap}`).emit('player:moved', {
        id: socketId,
        x: player.x,
        y: player.y,
        direction: player.direction
      });
    }
  }

  processMobDeath(target, killer) {
    const xpReward = target.xpReward ?? 10;
    killer.xp = (killer.xp ?? 0) + xpReward;
    let xpToNext = killer.xpToNextLevel ?? xpToNextLevel(killer.level ?? 1);
    while (killer.xp >= xpToNext) {
      killer.xp -= xpToNext;
      killer.level = (killer.level ?? 1) + 1;
      killer.xpToNextLevel = xpToNextLevel(killer.level);
      xpToNext = killer.xpToNextLevel;
    }
    this.spatialGrid.remove(target);
    this.combatSystem.clearAggro(target.id);
    this.questSystem.updateKill(killer, target.type);
    this.emitQuestProgress(killer.id, killer);

    const lootTable = MOB_LOOT[target.type];
    if (lootTable) {
      const drops = lootTable.roll();
      for (const d of drops) {
        if (d.itemId === 'gold') {
          this.spawnItem(target.currentMap, target.x, target.y, 'gold', d.amount);
        } else {
          this.spawnItem(target.currentMap, target.x, target.y, d.itemId, d.amount);
        }
      }
    } else {
      this.spawnItem(target.currentMap, target.x, target.y, 'gold', target.goldReward ?? 3);
    }
  }

  playerAttack(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { targetId } = data;
    const target = this.mobs.get(targetId) || this.players.get(targetId);
    if (!target || target.currentMap !== player.currentMap) return;

    const result = this.combatSystem.processAttack(player, target);
    if (!result) return;

    this.io.to(`map:${player.currentMap}`).emit('combat:attack', {
      attackerId: socketId,
      targetId: target.id,
      damage: result.damage,
      miss: result.miss,
      isCrit: result.isCrit
    });

    if (result.miss) return;

    if (this.players.get(targetId)) {
      this.io.to(targetId).emit('player:stats', {
        hp: target.hp, mana: target.mana, inventory: target.inventory,
        level: target.level, xp: target.xp, xpToNextLevel: target.xpToNextLevel, gold: target.gold
      });
    }

    if (result.targetDead && this.mobs.get(targetId)) {
      this.mobs.remove(targetId);
      this.io.to(`map:${player.currentMap}`).emit('mob:death', { id: targetId });
      this.processMobDeath(target, player);
      this.io.to(socketId).emit('player:stats', {
        hp: player.hp, mana: player.mana, inventory: player.inventory,
        level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel, gold: player.gold
      });
      this.saveCharacter(player);
    }
  }

  playerSkillUse(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { slotIndex, targetId } = data;
    const skillId = SKILL_BY_SLOT[slotIndex] || 'basic_attack';
    const target = targetId ? (this.mobs.get(targetId) || this.players.get(targetId)) : player;

    if (skillId === 'minor_heal') {
      const result = this.combatSystem.processSkill(player, player, skillId);
      if (result) {
        this.io.to(socketId).emit('player:stats', { hp: player.hp, mana: player.mana, inventory: player.inventory, level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel, gold: player.gold });
      }
      return;
    }

    if (!target || target.currentMap !== player.currentMap) return;
    const result = this.combatSystem.processSkill(player, target, skillId);
    if (!result) return;

    if (result.damage > 0) {
      this.io.to(`map:${player.currentMap}`).emit('combat:attack', {
        attackerId: socketId,
        targetId: target.id,
        damage: result.damage,
        miss: false,
        isCrit: false
      });
    }

    if (result.targetDead && this.mobs.get(targetId)) {
      this.mobs.remove(targetId);
      this.io.to(`map:${player.currentMap}`).emit('mob:death', { id: targetId });
      this.processMobDeath(target, player);
    }

    this.io.to(socketId).emit('player:stats', {
      hp: player.hp, mana: player.mana, inventory: player.inventory,
      level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel, gold: player.gold
    });
  }

  chatMessage(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { message, channel = 'local' } = data;
    if (!message || typeof message !== 'string') return;
    const trimmed = message.slice(0, 200);

    const payload = { id: socketId, name: player.name, message: trimmed, channel };

    if (channel === 'global') {
      this.io.emit('chat:message', payload);
    } else {
      this.io.to(`map:${player.currentMap}`).emit('chat:message', payload);
    }
  }

  itemUse(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { slotIndex } = data;
    const item = player.inventory[slotIndex];
    if (!item) return;

    if (item.type === 'consumable') {
      if (item.effect === 'heal') {
        player.hp = Math.min(player.maxHp, player.hp + (item.value || 20));
      }
      if (item.effect === 'mana') {
        player.mana = Math.min(player.maxMana, player.mana + (item.value || 10));
      }
      player.inventory[slotIndex] = null;
      this.saveCharacter(player);
      this.io.to(socketId).emit('player:stats', {
        hp: player.hp, mana: player.mana, inventory: player.inventory,
        level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel, gold: player.gold
      });
    }
  }

  itemPickup(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { itemId } = data;
    const item = this.items.get(itemId);
    if (!item || item.mapId !== player.currentMap) return;

    const dx = Math.abs(player.x - item.x);
    const dy = Math.abs(player.y - item.y);
    if (dx > 32 || dy > 32) return;

    const emptySlot = player.inventory.findIndex(s => s === null || s === undefined);
    if (emptySlot === -1) return;

    const invItem = {
      id: item.templateId,
      name: item.name,
      type: item.type,
      stackable: item.stackable,
      count: item.count || 1
    };
    if (item.effect) invItem.effect = item.effect;
    if (item.value !== undefined) invItem.value = item.value;
    player.inventory[emptySlot] = invItem;

    this.items.remove(itemId);
    this.saveCharacter(player);

    this.io.to(socketId).emit('player:stats', {
      hp: player.hp, mana: player.mana, inventory: player.inventory
    });
    this.io.to(`map:${player.currentMap}`).emit('item:removed', { id: itemId });
  }

  spawnItem(mapId, x, y, templateId, count = 1) {
    const item = this.items.spawn(mapId, x, y, templateId, count);
    this.io.to(`map:${mapId}`).emit('item:spawned', item);
  }

  npcInteract(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;

    const { npcId } = data;
    const quest = Object.values(QUESTS).find(q => q.npcGiver === npcId || q.npcTurnIn === npcId);
    if (quest) {
      const hasQuest = player.questProgress?.[quest.id];
      const canTurnIn = this.questSystem.canTurnIn(player, quest.id, npcId);
      if (canTurnIn) {
        this.questSystem.turnIn(player, quest.id);
        this.saveCharacter(player);
        this.io.to(socketId).emit('npc:dialogue', {
          npcId, npcName: npcId, text: quest.dialogue.complete,
          responses: [{ key: 'goodbye', label: 'Goodbye' }]
        });
        this.io.to(socketId).emit('player:stats', {
          hp: player.hp, mana: player.mana, inventory: player.inventory,
          level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel, gold: player.gold
        });
      } else if (!hasQuest) {
        this.io.to(socketId).emit('npc:dialogue', {
          npcId, npcName: npcId, questId: quest.id, text: quest.dialogue.offer,
          responses: [{ key: 'accept', label: 'Accept Quest' }, { key: 'decline', label: 'Decline' }, { key: 'goodbye', label: 'Goodbye' }]
        });
      } else {
        this.io.to(socketId).emit('npc:dialogue', {
          npcId, npcName: npcId, text: quest.dialogue.progress,
          responses: [{ key: 'goodbye', label: 'Goodbye' }]
        });
      }
    } else {
      this.io.to(socketId).emit('npc:dialogue', {
        npcId, npcName: npcId, text: 'Greetings, traveler.',
        responses: [{ key: 'goodbye', label: 'Goodbye' }]
      });
    }
  }

  questAccept(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return;
    const { questId, npcId } = data;
    if (this.questSystem.acceptQuest(player, questId)) {
      this.saveCharacter(player);
      this.io.to(socketId).emit('quest:accepted', { questId });
      this.emitQuestProgress(socketId, player);
    }
  }

  emitQuestProgress(socketId, player) {
    const progress = this.questSystem.getProgress(player);
    const quests = Object.entries(progress).map(([id, qp]) => {
      const q = QUESTS[id];
      return q ? { name: q.name, objectives: qp.objectives } : null;
    }).filter(Boolean);
    this.io.to(socketId).emit('quest:progress', { quests });
  }
}
