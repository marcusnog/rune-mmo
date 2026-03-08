/**
 * Overlay de debug (tecla F3)
 * @module utils/Debug
 */
export class DebugOverlay {
  constructor(scene) {
    this.scene = scene;
    this.visible = false;
    this.text = null;
    this.data = {};
    const key = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F3);
    key.on('down', () => this.toggle());
  }

  toggle() {
    this.visible = !this.visible;
    if (this.visible && !this.text) {
      this.text = this.scene.add.text(10, 10, '', {
        fontSize: '12px',
        color: '#00ff00',
        fontFamily: 'monospace'
      }).setScrollFactor(0).setDepth(10000);
    }
    if (this.text) this.text.setVisible(this.visible);
  }

  set(key, value) {
    this.data[key] = value;
  }

  update() {
    if (!this.visible || !this.text) return;
    const lines = Object.entries(this.data).map(([k, v]) => `${k}: ${v}`);
    this.text.setText(lines.join('\n'));
  }
}
