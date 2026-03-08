/**
 * EquipmentPanel - Character silhouette with equipment slots
 * Draggable panel
 */
export class EquipmentPanel {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 950;
    this.y = config.y ?? 300;
    this.width = config.width ?? 180;
    this.height = config.height ?? 240;
    this.onClose = config.onClose || (() => {});
    this.visible = false;
    this.slots = ['head', 'body', 'hands', 'feet', 'weapon', 'shield'];

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, this.height, 0x0f0a05, 0.92);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.panel.setScrollFactor(0);
    this.panel.setInteractive({ drag: true });
    this.scene.input.setDraggable(this.panel);

    this.title = this.scene.add.text(this.x, this.y - this.height / 2 + 18, 'Equipment', {
      fontSize: '12px', color: '#c8a84b', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.closeBtn = this.scene.add.rectangle(this.x + this.width / 2 - 20, this.y - this.height / 2 + 18, 24, 24, 0x4a3728, 1);
    this.closeBtn.setStrokeStyle(1, 0xc8a84b);
    this.closeBtn.setScrollFactor(0);
    this.closeBtn.setInteractive();
    this.closeText = this.scene.add.text(this.closeBtn.x, this.closeBtn.y, 'X', { fontSize: '10px', color: '#fff', fontFamily: 'Press Start 2P' }).setOrigin(0.5).setScrollFactor(0);
    this.closeBtn.on('pointerdown', () => this.onClose());

    const slotSize = 36;
    const positions = { head: [0, -40], body: [0, 0], hands: [-35, -10], feet: [0, 40], weapon: [40, -20], shield: [-40, -20] };
    this.equipSlots = {};
    for (const [key, [ox, oy]] of Object.entries(positions)) {
      const bg = this.scene.add.rectangle(this.x + ox, this.y + oy, slotSize, slotSize, 0x1a1510, 1);
      bg.setStrokeStyle(1, 0x4a3728);
      bg.setScrollFactor(0);
      this.equipSlots[key] = { bg, icon: null };
    }
    this.setVisible(false);
  }

  setVisible(visible) {
    this.visible = visible;
    this.panel.setVisible(visible);
    this.title.setVisible(visible);
    this.closeBtn.setVisible(visible);
    if (this.closeText) this.closeText.setVisible(visible);
    Object.values(this.equipSlots).forEach(s => {
      s.bg.setVisible(visible);
      if (s.icon) s.icon.setVisible(visible);
    });
  }

  toggle() {
    this.setVisible(!this.visible);
  }

  destroy() {
    this.panel?.destroy();
    this.title?.destroy();
    this.closeBtn?.destroy();
    this.closeText?.destroy();
    Object.values(this.equipSlots).forEach(s => {
      s.bg?.destroy();
      s.icon?.destroy();
    });
  }
}
