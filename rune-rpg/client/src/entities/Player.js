import AnimationController from './AnimationController.js';

export class PlayerEntity extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, textureKey = 'player-sheet', isLocal = false) {
    super(scene, x, y, textureKey, 0);
    scene.add.existing(this);
    this.setOrigin(0.5, 1);
    this.depth = 10;
    this.isLocal = isLocal;
    this.direction = 'down';
    this.hp = 130;
    this.maxHp = 130;
    this.mp = 25;
    this.maxMp = 25;
    this.xp = 0;
    this.maxXp = 100;
    this.level = 1;
    this.gold = 0;
    this.speed = 160;

    const tex = scene.textures.exists(textureKey) ? scene.textures.get(textureKey) : null;
    const src = tex?.getSourceImage();
    const fw = src ? (src.width >= 500 ? 64 : 48) : 48;
    const fh = src ? (src.height >= 500 ? 64 : 48) : 48;

    this.animCtrl = new AnimationController(scene, textureKey);
    this.animCtrl.setFrameSize(fw, fh);
    this.animCtrl.register();
    this.animCtrl.idle(this);

    this.nameLabel = scene.add.text(x, y - 30, '', {
      fontSize: '10px', color: '#e8d4a0',
      fontFamily: 'monospace',
      stroke: '#000000', strokeThickness: 2
    }).setOrigin(0.5).setDepth(6);
  }

  setPlayerName(name) {
    this.nameLabel?.setText(name || '');
  }

  setDirection(direction) {
    this.direction = direction;
    this.animCtrl?.idle(this);
  }

  move(direction) {
    this.direction = direction;
    this.animCtrl?.walk(this, direction);
  }

  idle() {
    this.animCtrl?.idle(this);
  }

  get animationController() {
    return this.animCtrl;
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (this.nameLabel) {
      this.nameLabel.setPosition(this.x, this.y - 30);
    }
    this.scene.events.emit('player-stats-update', {
      hp: this.hp, maxHp: this.maxHp,
      mp: this.mp, maxMp: this.maxMp,
      xp: this.xp, maxXp: this.maxXp,
      level: this.level, gold: this.gold
    });
  }

  destroy() {
    this.nameLabel?.destroy();
    super.destroy();
  }
}
