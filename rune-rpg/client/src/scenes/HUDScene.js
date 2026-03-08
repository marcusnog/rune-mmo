/**
 * HUDScene - Tibia + WoW style HUD using modular UI components
 */
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

import { PlayerFrame } from '../ui/PlayerFrame.js';
import { TargetFrame } from '../ui/TargetFrame.js';
import { MinimapPanel } from '../ui/MinimapPanel.js';
import { InventoryPanel } from '../ui/InventoryPanel.js';
import { SkillsPanel } from '../ui/SkillsPanel.js';
import { EquipmentPanel } from '../ui/EquipmentPanel.js';
import { Hotbar } from '../ui/Hotbar.js';
import { ChatBox } from '../ui/ChatBox.js';
import { BuffBar } from '../ui/BuffBar.js';
import { QuestTracker } from '../ui/QuestTracker.js';
import { DialogueBox } from '../ui/DialogueBox.js';

export default class HUDScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HUDScene' });
  }

  create() {
    this.createVignette();

    this.hp = 100;
    this.maxHp = 100;
    this.mana = 50;
    this.maxMana = 50;
    this.level = 1;
    this.xp = 0;
    this.xpToNextLevel = 150;
    this.gold = 100;
    this.playerName = '';
    this.inventory = [];
    this.quests = [];
    this.buffs = [];
    this.selectedTarget = null;
    this.attackCooldownUntil = 0;

    const gameScene = this.scene.get('GameScene');

    this.playerFrame = new PlayerFrame(this, { x: 140, y: 85 });
    this.targetFrame = new TargetFrame(this, { x: 480, y: 85 });
    this.targetFrame.onDeselect = () => {
      if (gameScene) gameScene.selectTarget(null);
    };

    this.minimap = new MinimapPanel(this, { x: GAME_WIDTH - 90, y: 70 });

    this.inventoryPanel = new InventoryPanel(this, {
      x: 1100, y: 380,
      onSlotClick: (idx) => {
        if (gameScene?.socket) gameScene.socket.sendItemUse(idx);
      },
      onClose: () => this.inventoryPanel.toggle()
    });

    this.skillsPanel = new SkillsPanel(this, {
      x: 1100, y: 180,
      onClose: () => this.skillsPanel.toggle()
    });

    this.equipmentPanel = new EquipmentPanel(this, {
      x: 950, y: 300,
      onClose: () => this.equipmentPanel.toggle()
    });

    const defaultSkills = [
      { name: 'Attack', color: 0xcc4444 },
      { name: 'Power Strike', color: 0xff6600 },
      { name: 'War Cry', color: 0xffcc00 },
      { name: 'Shield Block', color: 0x4488ff },
      { name: 'Minor Heal', color: 0x44ff44 },
      { name: 'Charge', color: 0xaa66ff }
    ];
    this.hotbar = new Hotbar(this, {
      skills: defaultSkills,
      onSlotClick: (idx) => this.onHotbarSlotClick(idx)
    });
    this.hotbar.updateSlots(defaultSkills, []);

    this.chatBox = new ChatBox(this, {
      x: 320, y: 560, width: 400, height: 180,
      onSend: (msg, channel) => {
        if (gameScene?.socket) gameScene.socket.sendChat(msg, channel === 'world' ? 'global' : channel);
      }
    });

    this.buffBar = new BuffBar(this, { x: GAME_WIDTH - 120, y: GAME_HEIGHT - 150 });
    this.questTracker = new QuestTracker(this, { x: GAME_WIDTH - 150, y: 200 });
    this.dialogueBox = new DialogueBox(this, {
      onResponse: (key) => this.onDialogueResponse(key)
    });

    gameScene?.events?.on('npc:dialogue', (data) => this.showDialogue(data));
    gameScene?.events?.on('quest:progress', (data) => this.questTracker.setQuests(Object.values(data.quests || {})));

    // Quick status: gold, XP bar
    this.goldText = this.add.text(GAME_WIDTH - 130, GAME_HEIGHT - 90, '100', {
      fontSize: '10px', color: '#ffd700', fontFamily: 'Press Start 2P'
    }).setOrigin(0, 0.5).setScrollFactor(0);
    this.goldIcon = this.add.circle(GAME_WIDTH - 155, GAME_HEIGHT - 90, 10, 0xffd700);
    this.goldIcon.setScrollFactor(0);

    this.xpBarBg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 95, 400, 8, 0x111122, 1);
    this.xpBarBg.setOrigin(0.5);
    this.xpBarBg.setScrollFactor(0);
    this.xpBar = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 95, 400, 8, 0xffd700, 1);
    this.xpBar.setOrigin(0.5);
    this.xpBar.setScrollFactor(0);
    this.xpText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 95, '0%', {
      fontSize: '8px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.iKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I);
    this.iKey.on('down', () => this.inventoryPanel.toggle());
    this.kKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
    this.kKey.on('down', () => this.skillsPanel.toggle());
    this.cKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.cKey.on('down', () => this.equipmentPanel.toggle());
    this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.eKey.on('down', () => this.onInteract());

    if (gameScene) {
      gameScene.events.on('player:position', this.onPlayerPosition, this);
      gameScene.events.on('player-moved', this.onPlayerMoved, this);
      gameScene.events.on('player-stats-update', (data) => this.updateStats(data));
      gameScene.events.on('target:selected', (target) => {
        this.selectedTarget = target;
        this.targetFrame.setTarget(target);
      });
      gameScene.events.on('target-changed', (target) => {
        this.selectedTarget = target;
        this.targetFrame.setTarget(target);
      });
      if (gameScene.mapWidth) {
        this.minimap.setMapData({
          mapWidth: gameScene.mapWidth,
          mapHeight: gameScene.mapHeight,
          tileWidth: gameScene.tileWidth,
          tileHeight: gameScene.tileHeight,
          collisionMap: gameScene.collisionMap
        });
      }
    }

    this.scale.on('resize', () => this.chatBox?.updateInputPosition?.());
    this.events.on('destroy', () => this.cleanup());
  }

  onHotbarSlotClick(idx) {
    const gameScene = this.scene.get('GameScene');
    if (!gameScene?.socket) return;
    if (idx === 0 && this.selectedTarget && Date.now() >= this.attackCooldownUntil) {
      gameScene.socket.sendAttack(this.selectedTarget.id);
      this.attackCooldownUntil = Date.now() + 1500;
      this.hotbar.setCooldown?.(0, 1500);
    } else if (idx >= 0 && idx <= 5) {
      gameScene.socket.sendSkillUse?.(idx + 1, this.selectedTarget?.id);
    } else if (idx >= 10 && idx < 18) {
      const invIdx = idx - 10;
      if (this.inventory[invIdx]) gameScene.socket.sendItemUse(invIdx);
    }
  }

  onInteract() {
    const gameScene = this.scene.get('GameScene');
    if (!gameScene?.localPlayer) return;
    const items = Array.from(gameScene.items?.values() ?? []);
    for (const item of items) {
      const dist = Phaser.Math.Distance.Between(gameScene.localPlayer.x, gameScene.localPlayer.y, item.x, item.y);
      if (dist < 48) {
        gameScene.socket?.sendItemPickup(item.itemId);
        return;
      }
    }
  }

  onPlayerPosition(data) {
    if (data && this.minimap) this.minimap.updatePlayerPosition(data.x, data.y);
  }

  onPlayerMoved(x, y, worldW, worldH) {
    if (this.minimap) this.minimap.updatePlayerPosition(x, y);
  }

  createVignette() {
    const c = document.createElement('canvas');
    c.width = GAME_WIDTH;
    c.height = GAME_HEIGHT;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 0.2, GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    if (!this.textures.exists('vignette')) this.textures.addCanvas('vignette', c);
    this.vignette = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'vignette');
    this.vignette.setScrollFactor(0);
    this.vignette.setDepth(5000);
    this.vignette.setAlpha(0.6);
  }

  update() {
    const gameScene = this.scene.get('GameScene');
    if (gameScene?.selectedTarget) {
      this.selectedTarget = gameScene.selectedTarget;
      this.targetFrame.setTarget(this.selectedTarget);
    }

    this.hotbar?.update?.();
    this.buffBar?.update?.();

    if (this.minimap?.playerDot?.visible) {
      const pulse = 0.8 + Math.sin(Date.now() * 0.005) * 0.2;
      this.minimap.playerDot.setScale(pulse);
    }
  }

  updateStats(data) {
    if (!data) return;
    this.hp = data.hp ?? this.hp;
    this.maxHp = data.maxHp ?? this.maxHp;
    this.mana = data.mana ?? data.mp ?? this.mana;
    this.maxMana = data.maxMana ?? data.maxMp ?? this.maxMana;
    this.level = data.level ?? this.level;
    this.xp = data.xp ?? this.xp;
    this.xpToNextLevel = data.xpToNextLevel ?? data.maxXp ?? this.xpToNextLevel;
    this.gold = data.gold ?? this.gold;
    this.playerName = data.name ?? this.playerName;
    this.inventory = data.inventory ?? this.inventory;

    this.playerFrame.updateStats({
      hp: this.hp, maxHp: this.maxHp, mana: this.mana, maxMana: this.maxMana,
      level: this.level, name: this.playerName
    });
    this.goldText.setText(this.gold.toLocaleString());
    const xpMax = this.xpToNextLevel || 100;
    this.xpBar.displayWidth = 400 * Math.max(0, Math.min(1, this.xp / xpMax));
    this.xpText.setText(`${Math.round(100 * this.xp / xpMax)}%`);
    this.inventoryPanel.updateSlots(this.inventory);
  }

  addChatMessage(name, message) {
    this.chatBox.addMessage(name, message, name === 'Sistema');
  }

  setTarget(target) {
    this.targetFrame.setTarget(target);
    if (target) this.selectedTarget = target;
  }

  showDialogue(data) {
    if (!this.dialogueBox) return;
    this.currentDialogue = data;
    this.dialogueBox.show(data.npcName, data.text, data.responses || []);
  }

  onDialogueResponse(key) {
    const d = this.currentDialogue;
    if (key === 'accept' && d?.questId) {
      const gameScene = this.scene.get('GameScene');
      gameScene?.socket?.sendQuestAccept?.(d.questId, d.npcId);
    }
    this.currentDialogue = null;
  }

  updateTargetHp(hp, maxHp) {
    this.targetFrame.updateTargetHp(hp, maxHp);
  }

  cleanup() {
    this.scale?.off('resize');
    this.playerFrame?.destroy();
    this.targetFrame?.destroy();
    this.minimap?.destroy();
    this.inventoryPanel?.destroy();
    this.skillsPanel?.destroy();
    this.equipmentPanel?.destroy();
    this.hotbar?.destroy();
    this.chatBox?.destroy();
    this.buffBar?.destroy();
    this.questTracker?.destroy();
    this.dialogueBox?.destroy();
  }
}
