/**
 * BuffBar - Active buff/debuff icons with countdown
 */
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

export class BuffBar {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? GAME_WIDTH - 120;
    this.y = config.y ?? GAME_HEIGHT - 150;
    this.buffs = [];
    this.maxVisible = 8;
    this.slotSize = 36;

    this.create();
  }

  create() {
    this.container = this.scene.add.container(this.x, this.y);
    this.slots = [];
    for (let i = 0; i < this.maxVisible; i++) {
      const sx = i * (this.slotSize + 4);
      const bg = this.scene.add.rectangle(sx, 0, this.slotSize, this.slotSize, 0x1a1510, 0.9);
      bg.setStrokeStyle(1, 0x4a3728);
      bg.setScrollFactor(0);
      const timer = this.scene.add.text(sx + this.slotSize / 2, this.slotSize / 2 + 10, '', {
        fontSize: '8px', color: '#fff', fontFamily: 'Press Start 2P'
      }).setOrigin(0.5).setScrollFactor(0);
      this.slots.push({ bg, timer, icon: null });
      this.container.add([bg, timer]);
    }
    this.container.setScrollFactor(0);
  }

  setBuffs(buffs) {
    this.buffs = buffs || [];
    this.slots.forEach((slot, i) => {
      if (slot.icon) { slot.icon.destroy(); slot.icon = null; }
      const buff = this.buffs[i];
      if (buff) {
        slot.bg.setVisible(true);
        slot.timer.setVisible(true);
        const color = buff.type === 'debuff' ? 0xff4444 : 0x44aa44;
        const sx = i * (this.slotSize + 4);
        slot.icon = this.scene.add.rectangle(sx + this.slotSize / 2, this.slotSize / 2, 24, 24, color);
        slot.icon.setScrollFactor(0);
        this.container.add(slot.icon);
        slot.timer.setText(String(Math.ceil((buff.expires - Date.now()) / 1000)));
      } else {
        slot.bg.setVisible(false);
        slot.timer.setVisible(false);
      }
    });
  }

  update(buffs) {
    if (buffs) this.setBuffs(buffs);
    const now = Date.now();
    this.buffs = this.buffs.filter(b => b.expires > now);
    this.slots.forEach((slot, i) => {
      const buff = this.buffs[i];
      if (buff) {
        const sec = Math.max(0, Math.ceil((buff.expires - now) / 1000));
        slot.timer.setText(String(sec));
      }
    });
  }

  destroy() {
    this.container?.destroy();
    this.slots.forEach(s => {
      s.icon?.destroy();
    });
  }
}
