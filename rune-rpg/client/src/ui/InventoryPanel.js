/**
 * InventoryPanel - 4x6 grid, draggable panel, close button
 * Tibia/WoW style dark panel
 */
export class InventoryPanel {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 1100;
    this.y = config.y ?? 380;
    this.width = config.width ?? 220;
    this.height = config.height ?? 320;
    this.cols = 4;
    this.rows = 6;
    this.slotSize = 42;
    this.slots = [];
    this.onSlotClick = config.onSlotClick || (() => {});
    this.onClose = config.onClose || (() => {});
    this.visible = false;

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, this.height, 0x0f0a05, 0.92);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.panel.setScrollFactor(0);
    this.panel.setInteractive({ drag: true });
    this.scene.input.setDraggable(this.panel);

    this.title = this.scene.add.text(this.x, this.y - this.height / 2 + 18, 'Inventory', {
      fontSize: '12px', color: '#c8a84b', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.closeBtn = this.scene.add.rectangle(this.x + this.width / 2 - 20, this.y - this.height / 2 + 18, 24, 24, 0x4a3728, 1);
    this.closeBtn.setStrokeStyle(1, 0xc8a84b);
    this.closeBtn.setScrollFactor(0);
    this.closeBtn.setInteractive();
    this.closeText = this.scene.add.text(this.closeBtn.x, this.closeBtn.y, 'X', { fontSize: '10px', color: '#fff', fontFamily: 'Press Start 2P' }).setOrigin(0.5).setScrollFactor(0);
    this.closeBtn.on('pointerdown', () => this.onClose());

    const startX = this.x - (this.cols * (this.slotSize + 4)) / 2 + this.slotSize / 2 + 2;
    const startY = this.y - this.height / 2 + 55;

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const idx = row * this.cols + col;
        const sx = startX + col * (this.slotSize + 4);
        const sy = startY + row * (this.slotSize + 4);
        const bg = this.scene.add.rectangle(sx, sy, this.slotSize + 2, this.slotSize + 2, 0x1a1510, 1);
        bg.setStrokeStyle(1, 0x4a3728);
        bg.setScrollFactor(0);
        bg.setInteractive();
        bg.on('pointerdown', () => this.onSlotClick(idx));
        bg.on('pointerover', () => bg.setStrokeStyle(2, 0xc8a84b));
        bg.on('pointerout', () => bg.setStrokeStyle(1, 0x4a3728));
        this.slots.push({ bg, icon: null, count: null, x: sx, y: sy, idx });
      }
    }

    this.panel.on('drag', (ptr, dragX, dragY) => {
      this.x = dragX;
      this.y = dragY;
      this.panel.setPosition(dragX, dragY);
      this.title.setPosition(dragX, dragY - this.height / 2 + 18);
      this.closeBtn.setPosition(dragX + this.width / 2 - 20, dragY - this.height / 2 + 18);
      if (this.closeText) this.closeText.setPosition(this.closeBtn.x, this.closeBtn.y);
      const startX = this.x - (this.cols * (this.slotSize + 4)) / 2 + this.slotSize / 2 + 2;
      const startY = this.y - this.height / 2 + 55;
      this.slots.forEach((s, i) => {
        const row = Math.floor(i / this.cols);
        const col = i % this.cols;
        const sx = startX + col * (this.slotSize + 4);
        const sy = startY + row * (this.slotSize + 4);
        s.bg.setPosition(sx, sy);
        if (s.icon) s.icon.setPosition(sx, sy);
        if (s.count) s.count.setPosition(sx + 12, sy - 12);
      });
    });

    this.setVisible(false);
  }

  setVisible(visible) {
    this.visible = visible;
    this.panel.setVisible(visible);
    this.title.setVisible(visible);
    this.closeBtn.setVisible(visible);
    if (this.closeText) this.closeText.setVisible(visible);
    this.slots.forEach(s => {
      s.bg.setVisible(visible);
      if (s.icon) s.icon.setVisible(visible);
      if (s.count) s.count.setVisible(visible);
    });
  }

  toggle() {
    this.setVisible(!this.visible);
  }

  updateSlots(inventory) {
    this.slots.forEach((slot, i) => {
      if (slot.icon) { slot.icon.destroy(); slot.icon = null; }
      if (slot.count) { slot.count.destroy(); slot.count = null; }
      const item = inventory?.[i];
      if (item) {
        const color = item.effect === 'heal' ? 0xff4444 : item.effect === 'mana' ? 0x4488ff : 0xffd700;
        slot.icon = this.scene.add.rectangle(slot.x, slot.y, 24, 24, color);
        slot.icon.setScrollFactor(0);
        if (item.count > 1) {
          slot.count = this.scene.add.text(slot.x + 12, slot.y - 12, 'x' + item.count, {
            fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
          }).setOrigin(0.5).setScrollFactor(0);
        }
      }
    });
  }

  destroy() {
    this.panel?.destroy();
    this.title?.destroy();
    this.closeBtn?.destroy();
    this.closeText?.destroy();
    this.slots.forEach(s => {
      s.bg?.destroy();
      s.icon?.destroy();
      s.count?.destroy();
    });
  }
}
