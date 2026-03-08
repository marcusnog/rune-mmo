/**
 * AnimationController - Registers and plays Phaser animations for sprites.
 * Layout: 4 rows (down/left/right/up) × cols frames.
 * Supports: (scene, spriteKey) for Player, (entity, scene, {sprite}) for MobEntity
 */
export default class AnimationController {
  constructor(sceneOrEntity, spriteKeyOrScene, options = {}) {
    if (typeof spriteKeyOrScene === 'string') {
      this.scene = sceneOrEntity;
      this.spriteKey = spriteKeyOrScene;
      this.sprite = null;
    } else {
      this.entity = sceneOrEntity;
      this.scene = spriteKeyOrScene;
      this.sprite = options.sprite || sceneOrEntity;
      this.spriteKey = this.sprite?.texture?.key || 'mob-placeholder';
    }
    this.direction = 'down';
    this.state = 'idle';
    this.registered = false;
    this.frameWidth = 48;
    this.frameHeight = 48;
  }

  register() {
    if (this.registered) return;
    const scene = this.scene;

    if (!scene.textures.exists(this.spriteKey)) {
      console.error('[AnimCtrl] Texture not found:', this.spriteKey);
      return;
    }

    const tex = scene.textures.get(this.spriteKey);
    const total = Math.max(1, (tex.frameTotal || 1) - 1);
    const src = tex.getSourceImage();
    const fw = this.frameWidth;
    const cols = Math.max(1, Math.floor(src.width / fw));

    const safe = (start, count) => {
      const frames = [];
      for (let i = start; i < start + count && i <= total; i++) frames.push(i);
      return frames.length ? frames : [Math.min(start, total)];
    };

    const reg = (key, frames, rate, repeat = -1) => {
      if (scene.anims.exists(key)) return;
      const validFrames = frames.filter(f => f <= total);
      if (!validFrames.length) return;
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(this.spriteKey, { frames: validFrames }),
        frameRate: rate,
        repeat
      });
    };

    reg(`${this.spriteKey}_idle_down`, safe(0, 1), 1);
    reg(`${this.spriteKey}_idle_left`, safe(cols, 1), 1);
    reg(`${this.spriteKey}_idle_right`, safe(cols * 2, 1), 1);
    reg(`${this.spriteKey}_idle_up`, safe(cols * 3, 1), 1);
    reg(`${this.spriteKey}_walk_down`, safe(0, Math.min(4, cols)), 8);
    reg(`${this.spriteKey}_walk_left`, safe(cols, Math.min(4, cols)), 8);
    reg(`${this.spriteKey}_walk_right`, safe(cols * 2, Math.min(4, cols)), 8);
    reg(`${this.spriteKey}_walk_up`, safe(cols * 3, Math.min(4, cols)), 8);
    reg(`${this.spriteKey}_attack_down`, safe(0, Math.min(3, cols)), 12, 0);
    reg(`${this.spriteKey}_death`, safe(0, Math.min(4, total)), 6, 0);

    this.registered = true;
  }

  play(sprite, state, direction) {
    if (!sprite || !this.registered) return;
    this._lastSprite = sprite;

    const dir = direction || this.direction;
    this.direction = dir;
    this.state = state;

    const key = `${this.spriteKey}_${state}_${dir}`;
    const fallback = `${this.spriteKey}_idle_down`;

    const animKey = this.scene.anims.exists(key) ? key :
      this.scene.anims.exists(fallback) ? fallback : null;

    if (animKey && sprite.anims?.currentAnim?.key !== animKey) {
      sprite.play(animKey, true);
    }
  }

  idle(sprite) { this.play(sprite, 'idle', this.direction); }
  walk(sprite, dir) { this.play(sprite, 'walk', dir); }
  attack(sprite) { this.play(sprite, 'attack', this.direction); }
  death(sprite) { this.play(sprite, 'death', this.direction); }

  setFrameSize(w, h) {
    this.frameWidth = w;
    this.frameHeight = h;
  }

  update(delta) {}
  getOffsetY() { return 0; }
  triggerAttack(duration) {
    const s = this._lastSprite || this.sprite;
    if (s) this.attack(s);
  }
  setDirection(dir) { this.direction = dir; }
  triggerHurt(kx, ky) {
    const s = this.sprite || this._lastSprite;
    if (s?.setTint) {
      s.setTint(0xff6666);
      this.scene.time.delayedCall(100, () => s?.clearTint?.());
    }
  }
  triggerDeath(onComplete) {
    const s = this.entity || this.sprite || this._lastSprite;
    this.scene.tweens.add({
      targets: s,
      angle: 90,
      duration: 500,
      ease: 'Power2',
      onComplete: () => {
        this.scene.tweens.add({
          targets: s,
          alpha: 0,
          duration: 800,
          onComplete: () => onComplete?.()
        });
      }
    });
  }
}
