/**
 * PlayerFrame - Portrait (52x52), level badge, HP/MP bars, name
 * Tibia/WoW style: dark panel rgba(15,10,5,0.92), golden border #c8a84b
 */
export class PlayerFrame {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? 80;
    this.y = config.y ?? 85;
    this.panelW = config.width ?? 260;
    this.panelH = config.height ?? 110;
    this.portraitSize = 52;
    this.barWidth = 160;

    this.create();
  }

  create() {
    const g = this.scene.add.graphics();
    g.fillStyle(0x0f0a05, 0.92);
    g.fillRoundedRect(this.x - this.panelW / 2, this.y - this.panelH / 2, this.panelW, this.panelH, 4);
    g.lineStyle(2, 0xc8a84b, 1);
    g.strokeRoundedRect(this.x - this.panelW / 2, this.y - this.panelH / 2, this.panelW, this.panelH, 4);
    g.setScrollFactor(0);
    this.panel = g;

    const portraitX = this.x - this.panelW / 2 + 36;
    const portraitY = this.y - 20;

    this.portraitBg = this.scene.add.rectangle(portraitX, portraitY, this.portraitSize + 4, this.portraitSize + 4, 0x1a1510, 1);
    this.portraitBg.setStrokeStyle(2, 0xc8a84b);
    this.portraitBg.setScrollFactor(0);

    this.portrait = this.scene.add.rectangle(portraitX, portraitY, this.portraitSize, this.portraitSize, 0x2d2d2d, 1);
    if (this.scene.textures.exists('portrait_frame')) {
      this.portraitFrame = this.scene.add.image(portraitX, portraitY, 'portrait_frame');
      this.portraitFrame.setDisplaySize(this.portraitSize, this.portraitSize);
      this.portraitFrame.setScrollFactor(0);
    }
    this.portrait.setScrollFactor(0);

    this.levelBadge = this.scene.add.circle(portraitX - this.portraitSize / 2 + 6, portraitY + this.portraitSize / 2 - 6, 14, 0xc8a84b, 1);
    this.levelBadge.setStrokeStyle(1, 0x8b7355);
    this.levelBadge.setScrollFactor(0);
    this.levelText = this.scene.add.text(portraitX - this.portraitSize / 2 + 6, portraitY + this.portraitSize / 2 - 6, '1', {
      fontSize: '10px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    const barsX = portraitX + this.portraitSize / 2 + 20;
    const barH = 10;

    this.hpBarBg = this.scene.add.rectangle(barsX, portraitY - 28, this.barWidth, barH, 0x111122, 1);
    this.hpBarBg.setOrigin(0, 0.5);
    this.hpBarBg.setScrollFactor(0);
    this.hpBar = this.scene.add.rectangle(barsX, portraitY - 28, this.barWidth, barH, 0xff3333, 1);
    this.hpBar.setOrigin(0, 0.5);
    this.hpBar.setScrollFactor(0);
    this.hpText = this.scene.add.text(barsX + this.barWidth / 2, portraitY - 28, '1500/1500', {
      fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.mpBarBg = this.scene.add.rectangle(barsX, portraitY - 14, this.barWidth, barH, 0x111122, 1);
    this.mpBarBg.setOrigin(0, 0.5);
    this.mpBarBg.setScrollFactor(0);
    this.mpBar = this.scene.add.rectangle(barsX, portraitY - 14, this.barWidth, barH, 0x3366ff, 1);
    this.mpBar.setOrigin(0, 0.5);
    this.mpBar.setScrollFactor(0);
    this.mpText = this.scene.add.text(barsX + this.barWidth / 2, portraitY - 14, '500/500', {
      fontSize: '9px', color: '#fff', fontFamily: 'Press Start 2P'
    }).setOrigin(0.5).setScrollFactor(0);

    this.nameText = this.scene.add.text(barsX, portraitY + 12, 'Player', {
      fontSize: '9px', color: '#aaa', fontFamily: 'Press Start 2P'
    }).setOrigin(0, 0.5).setScrollFactor(0);
  }

  updateStats(stats) {
    if (!stats) return;
    const hp = stats.hp ?? 100;
    const maxHp = stats.maxHp ?? 100;
    const mana = stats.mana ?? stats.mp ?? 50;
    const maxMana = stats.maxMana ?? stats.maxMp ?? 50;
    const level = stats.level ?? 1;
    this.levelText.setText(String(level));
    this.hpBar.displayWidth = this.barWidth * Math.max(0, hp / maxHp);
    this.hpText.setText(`${hp}/${maxHp}`);
    this.mpBar.displayWidth = this.barWidth * Math.max(0, mana / maxMana);
    this.mpText.setText(`${mana}/${maxMana}`);
    if (stats.name) this.nameText.setText(stats.name);
  }

  setPortrait(textureKey, frame) {
    if (this.portraitImg) this.portraitImg.destroy();
    if (this.scene.textures.exists(textureKey)) {
      this.portraitImg = this.scene.add.image(this.portrait.x, this.portrait.y, textureKey, frame);
      this.portraitImg.setDisplaySize(this.portraitSize - 4, this.portraitSize - 4);
      this.portraitImg.setScrollFactor(0);
      this.portrait.visible = false;
    }
  }

  destroy() {
    this.panel?.destroy();
    this.portraitBg?.destroy();
    this.portrait?.destroy();
    this.portraitFrame?.destroy();
    this.levelBadge?.destroy();
    this.levelText?.destroy();
    this.hpBarBg?.destroy();
    this.hpBar?.destroy();
    this.hpText?.destroy();
    this.mpBarBg?.destroy();
    this.mpBar?.destroy();
    this.mpText?.destroy();
    this.nameText?.destroy();
    this.portraitImg?.destroy();
  }
}
