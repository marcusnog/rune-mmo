/**
 * TargetFrame - Target portrait, HP, level, type (elite), X button
 * Red border enemies, green allies, yellow NPCs. Visible only when target selected.
 */
export class TargetFrame {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 480;
    this.y = config.y ?? 85;
    this.width = config.width ?? 230;
    this.height = config.height ?? 75;
    this.target = null;
    this.onDeselect = config.onDeselect || (() => {});

    this.create();
  }

  create() {
    this.panel = this.scene.add.rectangle(this.x, this.y, this.width, this.height, 0x0f0f0f, 0.95);
    this.panel.setStrokeStyle(2, 0x4a3728);
    this.panel.setAlpha(0);
    this.panel.setScrollFactor(0);

    const portraitX = this.x - 70;
    this.portraitBg = this.scene.add.circle(portraitX, this.y, 24, 0x1a1a1a, 0.95);
    this.portraitBg.setStrokeStyle(2, 0x4a3728);
    this.portraitBg.setScrollFactor(0);
    this.portrait = this.scene.add.circle(portraitX, this.y, 20, 0x3a3a3a, 1);
    this.portrait.setScrollFactor(0);

    this.levelBadge = this.scene.add.circle(portraitX - 16, this.y + 16, 10, 0x2a5a2a, 0.95);
    this.levelBadge.setStrokeStyle(1, 0x3d4d2a);
    this.levelBadge.setScrollFactor(0);
    this.levelText = this.scene.add.text(portraitX - 16, this.y + 16, '?', {
      fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    const barsX = this.x + 20;
    this.nameText = this.scene.add.text(barsX, this.y - 22, 'No target', {
      fontSize: '10px', color: '#aaa', fontFamily: 'Press Start 2P'
    }).setOrigin(0, 0.5).setScrollFactor(0);

    this.hpBarBg = this.scene.add.rectangle(barsX, this.y, 160, 8, 0x1a4d1a, 0.8);
    this.hpBarBg.setOrigin(0, 0.5);
    this.hpBarBg.setScrollFactor(0);
    this.hpBar = this.scene.add.rectangle(barsX, this.y, 160, 8, 0x22cc22, 1);
    this.hpBar.setOrigin(0, 0.5);
    this.hpBar.setScrollFactor(0);
    this.hpText = this.scene.add.text(barsX + 80, this.y, '0/0', {
      fontSize: '8px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    const closeX = this.x + this.width / 2 - 18;
    this.closeBtn = this.scene.add.rectangle(closeX, this.y - this.height / 2 + 12, 20, 20, 0x4a3728, 1);
    this.closeBtn.setStrokeStyle(1, 0xc8a84b);
    this.closeBtn.setScrollFactor(0);
    this.closeBtn.setInteractive();
    this.closeText = this.scene.add.text(closeX, this.y - this.height / 2 + 12, 'X', {
      fontSize: '10px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);
    this.closeBtn.on('pointerdown', () => {
      this.setTarget(null);
      this.onDeselect();
    });

    this.setVisible(false);
  }

  setVisible(visible) {
    this.panel.setAlpha(visible ? 1 : 0);
    this.portraitBg.setVisible(visible);
    this.portrait.setVisible(visible);
    this.levelBadge.setVisible(visible);
    this.levelText.setVisible(visible);
    this.nameText.setVisible(visible);
    this.hpBarBg.setVisible(visible);
    this.hpBar.setVisible(visible);
    this.hpText.setVisible(visible);
    this.closeBtn.setVisible(visible);
    this.closeText.setVisible(visible);
  }

  setTarget(target) {
    this.target = target;
    if (!target) {
      this.setVisible(false);
      this.nameText.setText('No target');
      return;
    }
    this.setVisible(true);

    const borderColor = target.type === 'mob' ? 0xcc4444 : target.type === 'npc' ? 0xc8a84b : 0x44cc44;
    this.panel.setStrokeStyle(2, borderColor);

    const name = target.name || target.type || 'Target';
    this.nameText.setText(name.slice(0, 14));

    if (target.type === 'mob') {
      const hp = target.hp ?? 30;
      const maxHp = target.maxHp ?? 30;
      const pct = hp / maxHp;
      this.hpBar.displayWidth = 160 * Math.max(0, pct);
      this.hpText.setText(`${hp}/${maxHp}`);
      this.levelText.setText(String(target.level ?? '?'));
      this.hpBarBg.setVisible(true);
      this.hpBar.setVisible(true);
      this.hpText.setVisible(true);
    } else {
      this.hpBarBg.setVisible(false);
      this.hpBar.setVisible(false);
      this.hpText.setVisible(false);
    }
  }

  updateTargetHp(hp, maxHp) {
    if (this.target && this.target.type === 'mob') {
      this.target.hp = hp;
      this.target.maxHp = maxHp ?? this.target.maxHp;
      this.hpBar.displayWidth = 160 * Math.max(0, hp / (maxHp || 1));
      this.hpText.setText(`${hp}/${maxHp || this.target.maxHp}`);
    }
  }

  destroy() {
    this.panel?.destroy();
    this.portraitBg?.destroy();
    this.portrait?.destroy();
    this.levelBadge?.destroy();
    this.levelText?.destroy();
    this.nameText?.destroy();
    this.hpBarBg?.destroy();
    this.hpBar?.destroy();
    this.hpText?.destroy();
    this.closeBtn?.destroy();
    this.closeText?.destroy();
  }
}
