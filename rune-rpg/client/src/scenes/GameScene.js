import { SocketClient } from '../network/SocketClient.js';
import { PlayerEntity } from '../entities/Player.js';
import { MobEntity } from '../entities/MobEntity.js';
import { NPCEntity } from '../entities/NPCEntity.js';
import MapLoader from '../utils/MapLoader.js';
import { InputSystem, InputAction } from '../systems/InputSystem.js';
import { DebugOverlay } from '../utils/Debug.js';
import { PLAYER_SPEED } from '../config/gameConfig.js';

const SHOW_DEBUG_GRID = false;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    this.load.json('map-forest', '/maps/forest.json');
    this.load.json('map-dungeon', '/maps/dungeon.json');
  }

  getFallbackMapData() {
    const w = 20;
    const h = 15;
    const size = w * h;
    const ground = Array(size).fill(0);
    const collision = Array(size).fill(0);
    for (let i = 0; i < w; i++) { ground[i] = 1; collision[i] = 1; ground[(h - 1) * w + i] = 1; collision[(h - 1) * w + i] = 1; }
    for (let i = 0; i < h; i++) { ground[i * w] = 1; collision[i * w] = 1; ground[i * w + w - 1] = 1; collision[i * w + w - 1] = 1; }
    return { width: w, height: h, tileWidth: 32, tileHeight: 32, spawnX: 5, spawnY: 5, ground, collision, portals: [] };
  }

  create() {
    try {
      this.cameras.main.setBackgroundColor('#1a3a1a');

      this.inputSystem = new InputSystem(this);
      this.debugOverlay = new DebugOverlay(this);

      this.players = new Map();
      this.mobs = new Map();
      this.items = new Map();
      this.dialogueBox = null;
      this.selectedTarget = null;
      this.currentMapId = 'start';

      let loaded;
      try {
        this.mapLoader = new MapLoader(this);
        loaded = this.mapLoader.load('map_start');
      } catch (mapErr) {
        console.warn('Map failed:', mapErr.message);
        this.mapLoader = new MapLoader(this);
        this.mapLoader.createFallbackWorld();
        loaded = this.mapLoader._fallbackReturn();
      }
      const { mapLayer, collisionMap, width, height, tileWidth, tileHeight, portals, npcs = [] } = loaded;
      const mapDataSrc = loaded.mapData || this.cache.json.get('map-start') || {};
      this.mapData = { ...mapDataSrc, spawnX: loaded.spawnX ?? mapDataSrc.spawnX ?? 5, spawnY: loaded.spawnY ?? mapDataSrc.spawnY ?? 5 };
      this.mapLayer = mapLayer;
      this.collisionMap = collisionMap;
      this.mapWidth = width;
      this.mapHeight = height;
      this.tileWidth = tileWidth;
      this.tileHeight = tileHeight;
      this.portals = portals || [];
      this.npcs = new Map();
      (npcs || []).forEach(n => {
        const wx = n.x * tileWidth + tileWidth / 2;
        const wy = n.y * tileHeight + tileHeight / 2;
        const npc = new NPCEntity(this, wx, wy, { npcId: n.npcId, type: 'quest', icon: '!' });
        this.npcs.set(n.npcId, npc);
      });
      this.createLocalPlayer();
      this.setupCamera();
      this.spawnMobsFromMap(loaded.spawns || []);

      this.socket = new SocketClient(this);
      this.socket.connect();

      if (!this.anims.exists('hit') && this.textures.exists('hit_effects')) {
        const tex = this.textures.get('hit_effects');
        const frameCount = Math.min((tex?.frameTotal || 1) - 1, 3);
        if (frameCount >= 0) {
          this.anims.create({ key: 'hit', frames: this.anims.generateFrameNumbers('hit_effects', { start: 0, end: frameCount }), frameRate: 12 });
        }
      }
      this.events.on('combat:attack', (data) => this.onCombatAttack(data));
      this.input.on('pointerdown', (pointer) => this.onPointerDown(pointer));

      this.scene.launch('HUDScene');
    } catch (err) {
      console.error('GameScene.create() failed:', err);
      this.add.rectangle(640, 360, 800, 100, 0x000000, 0.8);
      this.add.text(640, 360, 'Error loading game. Check console.\n' + (err?.message || String(err)), {
        color: '#ff4444', fontSize: '16px', align: 'center'
      }).setOrigin(0.5);
    }
  }

  createLocalPlayer() {
    const sx = this.mapData?.spawnX ?? 5;
    const sy = this.mapData?.spawnY ?? 5;
    const startX = sx * this.tileWidth + this.tileWidth / 2;
    const startY = sy * this.tileHeight + this.tileHeight / 2;

    const playerTex = this.textures.exists('player-hooded') ? 'player-hooded' : 'player-sheet';
    this.localPlayer = new PlayerEntity(this, startX, startY, playerTex, true);
    this.localPlayer.playerId = 'local';
    this.localPlayer.idle();
    this.playerShadow = this.add.ellipse(startX, startY + 2, 14, 6, 0x000000, 0.35);
    this.playerShadow.setDepth(9);
  }

  spawnMobsFromMap(spawns) {
    if (!spawns.length) return;
    spawns.forEach((s, idx) => {
      const wx = s.x * this.tileWidth + this.tileWidth / 2;
      const wy = s.y * this.tileHeight + this.tileHeight / 2;
      const count = s.maxCount || 1;
      for (let i = 0; i < count; i++) {
        const id = `mob_${s.x}_${s.y}_${i}`;
        if (!this.mobs.has(id)) {
          this.addMob({ id, x: wx + i * 24, y: wy, type: s.mobType || 'slime', hp: 30, maxHp: 30 });
        }
      }
    });
  }

  setupCamera() {
    this.cameras.main.setBounds(0, 0, this.mapWidth * this.tileWidth, this.mapHeight * this.tileHeight);
    this.cameras.main.startFollow(this.localPlayer, true, 0.08, 0.08);
    this.cameras.main.setZoom(2);
  }

  onCombatAttack(data) {
    const isAttacker = data.attackerId === this.socket?.playerId || data.attackerId === 'local';
    const isLocalTarget = data.targetId === this.localPlayer?.playerId || data.targetId === 'local';
    if (isAttacker && this.localPlayer?.animationController) {
      this.localPlayer.animationController.triggerAttack(500);
    }
    if (isLocalTarget && data.damage > 0) {
      this.cameras.main.flash(150, 255, 0, 0);
    }
    const mob = this.mobs.get(data.targetId);
    if (mob) {
      if (data.miss) {
        this.showDamageNumber(mob.x, mob.y - 16, 'MISS', 'miss');
      } else {
        if (mob.animationController) mob.animationController.triggerHurt(-4, -2);
        this.spawnHitParticles(mob.x, mob.y, 0xff6666);
        if (this.textures.exists('hit_effects') && this.anims.exists('hit')) {
          const fx = this.add.sprite(mob.x, mob.y - 16, 'hit_effects', 0);
          fx.setDepth(21);
          fx.play('hit');
          fx.on('animationcomplete', () => fx.destroy());
        }
        if (data.damage != null) {
          this.showDamageNumber(mob.x, mob.y - 16, data.damage, data.isCrit ? 'crit' : 'physical');
        }
      }
    }
  }

  spawnHitParticles(x, y, color = 0xff6666) {
    const colors = [color, 0xff4444, 0xff8888];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const p = this.add.circle(x, y, 2, colors[i % colors.length], 0.9);
      p.setDepth(20);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 16,
        y: y + Math.sin(angle) * 16,
        alpha: 0,
        duration: 300,
        ease: 'Power2',
        onComplete: () => p.destroy()
      });
    }
  }

  showDamageNumber(x, y, value, type = 'physical') {
    const colors = { physical: '#ffffff', magic: '#4488ff', healing: '#44ff44', crit: '#ffdd00', miss: '#aaaaaa' };
    const color = colors[type] || '#ffffff';
    const scale = type === 'crit' ? 1.6 : type === 'miss' ? 0.9 : 1;
    const text = type === 'miss' ? 'MISS' : (type === 'healing' ? `+${value}` : `-${value}`);
    const t = this.add.text(x, y, text, {
      fontSize: type === 'crit' ? '14px' : '10px',
      color,
      fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setDepth(22).setScale(scale);
    this.tweens.add({
      targets: t,
      y: y - 40,
      duration: 700,
      ease: 'Power2'
    });
    this.tweens.add({
      targets: t,
      alpha: 0,
      duration: 300,
      delay: 700,
      onComplete: () => t.destroy()
    });
  }

  onPointerDown(pointer) {
    const worldX = pointer.worldX;
    const worldY = pointer.worldY;

    for (const [npcId, npc] of this.npcs || new Map()) {
      const dist = Phaser.Math.Distance.Between(worldX, worldY, npc.x, npc.y);
      if (dist < 32) {
        this.socket?.sendNpcInteract?.(npcId);
        return;
      }
    }
    for (const [id, mob] of this.mobs) {
      const dist = Phaser.Math.Distance.Between(worldX, worldY, mob.x, mob.y);
      if (dist < 24) {
        const typeName = (mob.type || 'mob').charAt(0).toUpperCase() + (mob.type || 'mob').slice(1);
        this.selectTarget({ id, type: 'mob', name: typeName, hp: mob.hp, maxHp: mob.maxHp, level: mob.level });
        return;
      }
    }
    for (const [id, player] of this.players) {
      if (id === 'local') continue;
      const dist = Phaser.Math.Distance.Between(worldX, worldY, player.x, player.y);
      if (dist < 24) {
        this.selectTarget({ id, type: 'player', name: player.name });
        return;
      }
    }

    this.selectTarget(null);

    const tileX = Math.floor(worldX / this.tileWidth);
    const tileY = Math.floor(worldY / this.tileHeight);
    if (this.isWalkable(tileX, tileY)) {
      this.localPlayer.targetX = worldX;
      this.localPlayer.targetY = worldY;
    }
  }

  selectTarget(target) {
    this.selectedTarget = target ? (typeof target === 'object' ? target : { id: target, type: 'mob', name: 'Alvo' }) : null;
    this.events.emit('target:selected', this.selectedTarget);
    this.events.emit('target-changed', this.selectedTarget);
    const hud = this.scene.get('HUDScene');
    if (hud?.setTarget) hud.setTarget(this.selectedTarget);
  }

  isWalkable(tileX, tileY) {
    if (tileX < 0 || tileX >= this.mapWidth || tileY < 0 || tileY >= this.mapHeight) return false;
    const c = this.collisionMap[tileY]?.[tileX] ?? 1;
    return c === 0;
  }

  update(time, delta) {
    if (!this.localPlayer || !this.inputSystem) return;

    const ac = this.localPlayer.animationController;
    if (ac) ac.update(delta);

    if (this.playerShadow) this.playerShadow.setPosition(this.localPlayer.x, this.localPlayer.y + 2);

    this.inputSystem.update();
    const { vx, vy } = this.inputSystem.getMoveVector();
    const speed = PLAYER_SPEED;

    if (this.inputSystem.getJustPressed(InputAction.ATTACK) && this.selectedTarget && this.socket?.connected) {
      this.socket.sendAttack(this.selectedTarget.id);
    }

    for (const [id, item] of this.items) {
      const itemY = item.baseY + Math.sin(Date.now() * 0.002 + (typeof id === 'string' ? id.length : 0)) * 3;
      item.y = itemY;
      const dist = Phaser.Math.Distance.Between(this.localPlayer.x, this.localPlayer.y, item.x, item.y);
      if (dist < 36 && !item.pickupSent && this.socket?.connected) {
        item.pickupSent = true;
        this.socket.sendItemPickup(id);
        break;
      }
    }

    const dir = this.inputSystem.getDirection();
    if (vx !== 0 || vy !== 0) {
      this.localPlayer.move(dir);
      const newX = this.localPlayer.x + vx * speed * delta / 1000;
      const newY = this.localPlayer.y + vy * speed * delta / 1000;
      const tileX = Math.floor(newX / this.tileWidth);
      const tileY = Math.floor(newY / this.tileHeight);
      if (this.isWalkable(tileX, tileY)) {
        this.localPlayer.x = newX;
        this.localPlayer.y = newY;
        this.localPlayer.direction = dir;
        if (this.socket?.connected) this.socket.sendMove(newX, newY, dir);
      }
    } else {
      this.localPlayer.idle();
    }

    for (const mob of this.mobs.values()) {
      if (mob.animationController) mob.animationController.update(delta);
    }

    if (SHOW_DEBUG_GRID && this.mapWidth && this.tileWidth) {
      if (!this._debugGrid) {
        const g = this.add.graphics();
        g.lineStyle(1, 0xff0000, 0.3);
        for (let x = 0; x <= this.mapWidth; x++) {
          g.lineBetween(x * this.tileWidth, 0, x * this.tileWidth, this.mapHeight * this.tileHeight);
        }
        for (let y = 0; y <= this.mapHeight; y++) {
          g.lineBetween(0, y * this.tileHeight, this.mapWidth * this.tileWidth, y * this.tileHeight);
        }
        g.setDepth(100);
        this._debugGrid = g;
      }
    } else if (this._debugGrid) {
      this._debugGrid.destroy();
      this._debugGrid = null;
    }

    if (this.debugOverlay) {
      this.debugOverlay.set('FPS', delta > 0 ? Math.round(1000 / delta) : 0);
      this.debugOverlay.set('Entities', (this.mobs?.size ?? 0) + (this.players?.size ?? 0));
      this.debugOverlay.update();
    }

    this.events.emit('player:position', {
      x: this.localPlayer.x,
      y: this.localPlayer.y,
      direction: this.localPlayer.direction
    });

    const mapW = this.mapWidth * this.tileWidth || 1280;
    const mapH = this.mapHeight * this.tileHeight || 960;
    this.events.emit('player-moved', this.localPlayer.x, this.localPlayer.y, mapW, mapH);

    this.events.emit('player-stats-update', {
      hp: this.localPlayer.hp ?? 130,
      maxHp: this.localPlayer.maxHp ?? 130,
      mp: this.localPlayer.mp ?? 25,
      maxMp: this.localPlayer.maxMp ?? 25,
      xp: this.localPlayer.xp ?? 0,
      maxXp: this.localPlayer.maxXp ?? 100,
      level: this.localPlayer.level ?? 1,
      gold: this.localPlayer.gold ?? 0,
    });
  }

  addRemotePlayer(data) {
    const textureKey = (data.spriteKey && this.textures.exists(data.spriteKey)) ? data.spriteKey : 'player-sheet';
    const player = new PlayerEntity(this, data.x, data.y, textureKey, false);
    player.playerId = data.id;
    player.name = data.name || 'Player';
    player.setDirection(data.direction || 'down');
    this.players.set(data.id, player);
  }

  removeRemotePlayer(id) {
    const sprite = this.players.get(id);
    if (sprite) {
      sprite.destroy();
      this.players.delete(id);
    }
  }

  addMob(data) {
    const mob = new MobEntity(this, data.x, data.y, data);
    this.mobs.set(data.id, mob);
  }

  addItem(data) {
    const potionIds = ['potion', 'manaPotion', 'health_pot'];
    const key = potionIds.includes(data.templateId) ? 'item-potion' : 'item-gold';
    const baseY = data.y;
    const container = this.add.container(data.x, baseY);
    const shadow = this.add.ellipse(0, 4, 10, 4, 0x000000, 0.3);
    const sprite = this.add.sprite(0, 0, key);
    sprite.setOrigin(0.5);
    container.add([shadow, sprite]);
    container.itemId = data.id;
    container.baseY = baseY;
    container.depth = 3;
    container.setInteractive(new Phaser.Geom.Circle(0, 0, 20), Phaser.Geom.Circle.Contains);
    container.on('pointerdown', () => {
      if (Phaser.Math.Distance.Between(this.localPlayer.x, this.localPlayer.y, container.x, container.y) < 40) {
        this.socket.sendItemPickup(data.id);
      }
    });
    this.items.set(data.id, container);
  }

  removeItem(id) {
    const item = this.items.get(id);
    if (item) {
      this.spawnPickupParticles(item.x, item.y);
      item.destroy();
      this.items.delete(id);
    }
  }

  spawnPickupParticles(x, y) {
    const colors = [0xffd700, 0xffcc44, 0xffaa00];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const p = this.add.circle(x, y, 2, colors[i % colors.length], 0.9);
      p.setDepth(20);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 20,
        y: y + Math.sin(angle) * 20,
        alpha: 0,
        duration: 400,
        ease: 'Power2',
        onComplete: () => p.destroy()
      });
    }
  }

  playMobDeath(id) {
    const mob = this.mobs.get(id);
    if (!mob) return;
    if (mob.animationController) {
      mob.animationController.triggerDeath(() => {
        mob.destroy();
        this.mobs.delete(id);
        if (this.selectedTarget?.id === id) {
          this.selectedTarget = null;
          this.scene.get('HUDScene')?.setTarget(null);
        }
      });
    } else {
      this.removeMob(id);
    }
  }

  removeMob(id) {
    const sprite = this.mobs.get(id);
    if (sprite) {
      sprite.destroy();
      this.mobs.delete(id);
    }
    if (this.selectedTarget?.id === id) {
      this.selectedTarget = null;
      this.scene.get('HUDScene')?.setTarget(null);
    }
  }

  updateRemotePlayer(id, data) {
    const player = this.players.get(id);
    if (player) {
      player.setDirection(data.direction || player.direction);
      player.move(data.direction || player.direction);
      this.tweens.add({
        targets: player,
        x: data.x,
        y: data.y,
        duration: 100,
        ease: 'Linear',
        onComplete: () => {
          if (player && player.idle) player.idle();
        }
      });
    }
  }

  getLocalPlayerData() {
    return {
      x: this.localPlayer?.x,
      y: this.localPlayer?.y,
      direction: this.localPlayer?.direction
    };
  }
}
