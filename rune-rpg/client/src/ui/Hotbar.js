/**
 * Hotbar - Dual row (10+8 slots), 52x52, cooldown overlay, keybinds
 * WoW style with keys 1-0, Q,E,R...
 */
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

export class Hotbar {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.slotSize = 52;
    this.slotGap = 4;
    this.row1Slots = 10;
    this.row2Slots = 8;
    this.row1Keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
    this.row2Keys = ['Q', 'E', 'R', 'F', 'Z', 'X', 'C', 'V'];
    this.slots = [];
    this.selectedSlot = 0;
    this.onSlotClick = config.onSlotClick || (() => {});
    this.skills = config.skills || [];
    this.cooldowns = {};

    this.create();
  }

  create() {
    const totalW1 = this.row1Slots * (this.slotSize + this.slotGap) + this.slotGap;
    const totalW2 = this.row2Slots * (this.slotSize + this.slotGap) + this.slotGap;
    const totalW = Math.max(totalW1, totalW2);
    const totalH = (this.slotSize + this.slotGap) * 2 + this.slotGap;
    this.x = GAME_WIDTH / 2;
    this.y = GAME_HEIGHT - 80;

    this.container = this.scene.add.rectangle(this.x, this.y, totalW + 16, totalH + 8, 0x0f0a05, 0.92);
    this.container.setStrokeStyle(2, 0xc8a84b);
    this.container.setScrollFactor(0);

    const createRow = (count, keys, rowIndex) => {
      const rowW = count * (this.slotSize + this.slotGap) + this.slotGap;
      const startX = this.x - rowW / 2 + this.slotSize / 2 + this.slotGap;
      const startY = this.y - (rowIndex === 0 ? (this.slotSize + this.slotGap) / 2 : -(this.slotSize + this.slotGap) / 2);

      for (let i = 0; i < count; i++) {
        const baseIdx = rowIndex * 10 + i;
        const x = startX + i * (this.slotSize + this.slotGap);
        const y = startY;

        const bg = this.scene.add.rectangle(x, y, this.slotSize + 2, this.slotSize + 2, 0x1a1510, 1);
        bg.setStrokeStyle(baseIdx === this.selectedSlot ? 2 : 1, baseIdx === this.selectedSlot ? 0xc8a84b : 0x4a3728);
        bg.setScrollFactor(0);
        bg.setInteractive();
        const idx = baseIdx;
        bg.on('pointerdown', () => {
          this.selectedSlot = idx;
          this.updateHighlight();
          this.onSlotClick(idx);
        });
        bg.on('pointerover', () => bg.setStrokeStyle(2, 0xc8a84b));
        bg.on('pointerout', () => bg.setStrokeStyle(idx === this.selectedSlot ? 2 : 1, idx === this.selectedSlot ? 0xc8a84b : 0x4a3728));

        const keyLabel = this.scene.add.text(x - this.slotSize / 2 + 6, y - this.slotSize / 2 + 6, keys[i] || '', {
          fontSize: '8px', color: '#888', fontFamily: 'Press Start 2P'
        }).setOrigin(0).setScrollFactor(0);

        this.slots.push({ bg, keyLabel, x, y, idx, icon: null, cooldownOverlay: null, countText: null });
      }
    };

    createRow(this.row1Slots, this.row1Keys, 0);
    createRow(this.row2Slots, this.row2Keys, 1);
  }

  updateHighlight() {
    this.slots.forEach((s, i) => {
      s.bg.setStrokeStyle(i === this.selectedSlot ? 2 : 1, i === this.selectedSlot ? 0xc8a84b : 0x4a3728);
    });
  }

  setSkills(skills) {
    this.skills = skills || [];
  }

  setCooldown(slotIndex, durationMs) {
    this.cooldowns[slotIndex] = { end: Date.now() + durationMs, duration: durationMs };
  }

  update() {
    const now = Date.now();
    this.slots.forEach((slot, i) => {
      const cd = this.cooldowns[i];
      if (cd && now < cd.end) {
        if (!slot.cooldownOverlay) {
          slot.cooldownOverlay = this.scene.add.rectangle(slot.x, slot.y, this.slotSize, this.slotSize, 0x000000, 0.6);
          slot.cooldownOverlay.setScrollFactor(0);
        }
        slot.cooldownOverlay.alpha = 0.6;
      } else {
        if (slot.cooldownOverlay) {
          slot.cooldownOverlay.destroy();
          slot.cooldownOverlay = null;
        }
        this.cooldowns[i] = null;
        delete this.cooldowns[i];
      }
    });
  }

  updateSlots(skills, items) {
    const all = [...(skills || []), ...(items || [])];
    this.slots.forEach((slot, i) => {
      if (slot.icon) { slot.icon.destroy(); slot.icon = null; }
      if (slot.countText) { slot.countText.destroy(); slot.countText = null; }
      const data = all[i];
      if (data) {
        const color = data.color || 0x4488ff;
        slot.icon = this.scene.add.rectangle(slot.x, slot.y, 32, 32, color);
        slot.icon.setScrollFactor(0);
        if (data.count > 1) {
          slot.countText = this.scene.add.text(slot.x + this.slotSize / 2 - 6, slot.y + this.slotSize / 2 - 6, String(data.count), {
            fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
          }).setOrigin(1, 1).setScrollFactor(0);
        }
      }
    });
  }

  destroy() {
    this.container?.destroy();
    this.slots.forEach(s => {
      s.bg?.destroy();
      s.keyLabel?.destroy();
      s.icon?.destroy();
      s.cooldownOverlay?.destroy();
      s.countText?.destroy();
    });
  }
}
