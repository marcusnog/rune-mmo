import { io } from 'socket.io-client';

export class SocketClient {
  constructor(gameScene) {
    this.gameScene = gameScene;
    this.socket = null;
    this.playerId = null;
    this.lastMoveTime = 0;
    this.moveThrottleMs = 50;
  }

  connect() {
    const url = ''; // Same origin: Vite proxy in dev, Express in production
    const token = this.gameScene.registry.get('token');
    const characterId = this.gameScene.registry.get('characterId') ?? this.gameScene.scene.settings.data?.characterId;
    this.socket = io(url, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      auth: { token }
    });

    this.socket.on('connect', () => {
      if (token && characterId) {
        this.socket.emit('player:join', { token, characterId });
      } else {
        this.socket.emit('player:join', { name: 'Player' });
      }
    });

    this.socket.on('player:error', (data) => {
      console.error('Player error:', data?.message);
    });

    this.socket.on('player:joined', (player) => {
      this.playerId = player.id;
      const hud = this.gameScene.scene.get('HUDScene');
      if (hud) hud.addChatMessage('Sistema', 'Bem-vindo ao Rune MMO!');
      if (hud && player.name) hud.addChatMessage('Sistema', `${player.name} entrou no servidor.`);
      const lp = this.gameScene.localPlayer;
      if (lp) {
        lp.x = player.x;
        lp.y = player.y;
        lp.direction = player.direction;
        if (player.hp != null) lp.hp = player.hp;
        if (player.maxHp != null) lp.maxHp = player.maxHp;
        if (player.mp != null) lp.mp = player.mp;
        if (player.maxMp != null) lp.maxMp = player.maxMp;
        if (player.mana != null) lp.mp = player.mana;
        if (player.maxMana != null) lp.maxMp = player.maxMana;
        if (player.xp != null) lp.xp = player.xp;
        if (player.maxXp != null) lp.maxXp = player.maxXp;
        if (player.level != null) lp.level = player.level;
        if (player.gold != null) lp.gold = player.gold;
        if (player.spriteKey && this.gameScene.textures.exists(player.spriteKey)) {
          lp.setTexture(player.spriteKey);
        }
      }
      this.gameScene.events.emit('player:stats', player);
      if (hud) hud.updateStats(player);
    });

    this.socket.on('players:list', (players) => {
      players.forEach(p => this.gameScene.addRemotePlayer(p));
    });

    this.socket.on('player:spawn', (player) => {
      this.gameScene.addRemotePlayer(player);
    });

    this.socket.on('player:despawn', (data) => {
      this.gameScene.removeRemotePlayer(data.id);
    });

    this.socket.on('player:moved', (data) => {
      this.gameScene.updateRemotePlayer(data.id, data);
    });

    this.socket.on('chat:message', (data) => {
      const hud = this.gameScene.scene.get('HUDScene');
      if (hud) hud.addChatMessage(data.name, data.message);
    });

    this.socket.on('player:stats', (data) => {
      const lp = this.gameScene.localPlayer;
      if (lp) {
        if (data.hp != null) lp.hp = data.hp;
        if (data.maxHp != null) lp.maxHp = data.maxHp;
        if (data.mp != null) lp.mp = data.mp;
        if (data.maxMp != null) lp.maxMp = data.maxMp;
        if (data.mana != null) lp.mp = data.mana;
        if (data.maxMana != null) lp.maxMp = data.maxMana;
        if (data.xp != null) lp.xp = data.xp;
        if (data.maxXp != null) lp.maxXp = data.maxXp;
        if (data.level != null) lp.level = data.level;
        if (data.gold != null) lp.gold = data.gold;
      }
      const hud = this.gameScene.scene.get('HUDScene');
      if (hud) hud.updateStats(data);
    });

    this.socket.on('combat:attack', (data) => {
      this.gameScene.events.emit('combat:attack', data);
      const mob = this.gameScene.mobs.get(data.targetId);
      if (mob && !data.miss) {
        mob.hp = Math.max(0, (mob.hp ?? 30) - (data.damage ?? 0));
        if (mob.updateHp) mob.updateHp(mob.hp, mob.maxHp);
        const hud = this.gameScene.scene.get('HUDScene');
        if (hud && this.gameScene.selectedTarget?.id === data.targetId) {
          hud.updateTargetHp?.(mob.hp, mob.maxHp ?? 30);
        }
      }
    });

    this.socket.on('mobs:list', (mobs) => {
      mobs.forEach(m => this.gameScene.addMob(m));
    });

    this.socket.on('mob:death', (data) => {
      this.gameScene.playMobDeath(data.id);
    });

    this.socket.on('item:spawned', (item) => {
      this.gameScene.addItem(item);
    });

    this.socket.on('item:removed', (data) => {
      this.gameScene.removeItem(data.id);
    });

    this.socket.on('npc:dialogue', (data) => {
      this.gameScene.events.emit('npc:dialogue', data);
    });

    this.socket.on('quest:accepted', (data) => {
      this.gameScene.events.emit('quest:accepted', data);
    });

    this.socket.on('quest:progress', (data) => {
      this.gameScene.events.emit('quest:progress', data);
    });
  }

  sendMove(x, y, direction) {
    if (!this.socket?.connected) return;
    const now = Date.now();
    if (now - this.lastMoveTime < this.moveThrottleMs) return;
    this.lastMoveTime = now;
    this.socket.emit('player:move', { x, y, direction });
  }

  sendAttack(targetId) {
    if (this.socket?.connected) {
      this.socket.emit('player:attack', { targetId });
    }
  }

  sendChat(message, channel = 'local') {
    if (this.socket?.connected) {
      this.socket.emit('chat:message', { message, channel });
    }
  }

  sendItemUse(slotIndex) {
    if (this.socket?.connected) {
      this.socket.emit('item:use', { slotIndex });
    }
  }

  sendItemPickup(itemId) {
    if (this.socket?.connected) {
      this.socket.emit('item:pickup', { itemId });
    }
  }

  sendSkillUse(slotIndex, targetId) {
    if (this.socket?.connected) {
      this.socket.emit('skill:use', { slotIndex, targetId: targetId || this.gameScene?.selectedTarget?.id });
    }
  }

  sendNpcInteract(npcId) {
    if (this.socket?.connected) {
      this.socket.emit('npc:interact', { npcId });
    }
  }

  sendQuestAccept(questId, npcId) {
    if (this.socket?.connected) {
      this.socket.emit('quest:accept', { questId, npcId });
    }
  }
}
