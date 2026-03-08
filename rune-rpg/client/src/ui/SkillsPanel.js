/**
 * SkillsPanel - Skill list with values
 * Draggable panel, Tibia/WoW style
 */
export class SkillsPanel {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 1100;
    this.y = config.y ?? 180;
    this.width = config.width ?? 200;
    this.height = config.height ?? 280;
    this.skills = [];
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

    this.title = this.scene.add.text(this.x, this.y - this.height / 2 + 18, 'Skills', {
      fontSize: '12px', color: '#c8a84b', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.closeBtn = this.scene.add.rectangle(this.x + this.width / 2 - 20, this.y - this.height / 2 + 18, 24, 24, 0x4a3728, 1);
    this.closeBtn.setStrokeStyle(1, 0xc8a84b);
    this.closeBtn.setScrollFactor(0);
    this.closeBtn.setInteractive();
    this.closeText = this.scene.add.text(this.closeBtn.x, this.closeBtn.y, 'X', { fontSize: '10px', color: '#fff', fontFamily: 'Press Start 2P' }).setOrigin(0.5).setScrollFactor(0);
    this.closeBtn.on('pointerdown', () => this.onClose());

    this.skillLines = [];
    const startY = this.y - this.height / 2 + 45;
    for (let i = 0; i < 8; i++) {
      const text = this.scene.add.text(this.x - this.width / 2 + 12, startY + i * 28, '', {
        fontSize: '9px', color: '#aaa', fontFamily: 'Press Start 2P'
      }).setOrigin(0, 0.5).setScrollFactor(0);
      this.skillLines.push(text);
    }
    this.setVisible(false);
  }

  setVisible(visible) {
    this.visible = visible;
    this.panel.setVisible(visible);
    this.title.setVisible(visible);
    this.closeBtn.setVisible(visible);
    if (this.closeText) this.closeText.setVisible(visible);
    this.skillLines.forEach(l => l.setVisible(visible));
  }

  toggle() {
    this.setVisible(!this.visible);
  }

  updateSkills(skills) {
    this.skills = skills || [];
    this.skillLines.forEach((line, i) => {
      const skill = this.skills[i];
      if (skill) {
        line.setText(`${skill.name}: ${skill.value ?? '-'}`);
      } else {
        line.setText('');
      }
    });
  }

  destroy() {
    this.panel?.destroy();
    this.title?.destroy();
    this.closeBtn?.destroy();
    this.closeText?.destroy();
    this.skillLines.forEach(l => l?.destroy());
  }
}
