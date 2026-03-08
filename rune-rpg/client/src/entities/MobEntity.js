/**
 * MobEntity - Phaser container for mobs with HP bar, animations
 */
import AnimationController from './AnimationController.js';

export class MobEntity extends Phaser.GameObjects.Container {
  constructor(scene, x, y, data) {
    super(scene, x, y);
    scene.add.existing(this);

    const type = data.type || 'slime';
    const texKey = scene.textures.exists(`mob-${type}`) ? `mob-${type}` : 'mob-placeholder';

    const shadow = scene.add.ellipse(0, 2, 14, 6, 0x000000, 0.35);
    const sprite = scene.add.sprite(0, 0, texKey);
    sprite.setOrigin(0.5, 1);
    this.add([shadow, sprite]);

    this.mobId = data.id;
    this.type = type;
    this.hp = data.hp ?? 30;
    this.maxHp = data.maxHp ?? 30;
    this.isElite = data.isElite ?? false;
    this.depth = 5;

    this.animationController = new AnimationController(this, scene, { sprite });
    this.animationController.spriteKey = texKey;
    if (scene.textures.exists(texKey)) {
      this.animationController.setFrameSize(48, 48);
      this.animationController.register();
    }

    const barWidth = this.isElite ? 40 : 28;
    const barHeight = 4;
    this.hpBarBg = scene.add.rectangle(0, -36, barWidth, barHeight, 0x330000, 1);
    this.hpBarBg.setOrigin(0.5, 0);
    this.hpBar = scene.add.rectangle(0, -36, barWidth, barHeight, 0xff3333, 1);
    this.hpBar.setOrigin(0.5, 0);
    this.add([this.hpBarBg, this.hpBar]);
  }

  updateHp(hp, maxHp) {
    this.hp = hp;
    this.maxHp = maxHp ?? this.maxHp;
    const pct = Math.max(0, this.hp / this.maxHp);
    const w = this.isElite ? 40 : 28;
    this.hpBar.setDisplaySize(w * pct, 4);
  }
}
