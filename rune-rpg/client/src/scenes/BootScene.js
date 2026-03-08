/**
 * BootScene - Loads all game assets. Uses real PNGs from /assets/.
 * Fallback placeholders only when asset fails to load (404).
 */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#0a0a0f');

    const title = this.add.text(W / 2, H / 2 - 60, 'RUNE MMO', {
      fontSize: '32px', color: '#c8a84b', fontFamily: 'monospace',
      stroke: '#7a6428', strokeThickness: 4
    }).setOrigin(0.5);

    const loadingText = this.add.text(W / 2, H / 2, 'Loading...', {
      fontSize: '16px', color: '#888899', fontFamily: 'monospace'
    }).setOrigin(0.5);

    const barBg = this.add.rectangle(W / 2, H / 2 + 40, 404, 24, 0x222233).setOrigin(0.5);
    const bar = this.add.rectangle(W / 2 - 200, H / 2 + 40, 0, 20, 0xc8a84b).setOrigin(0, 0.5);

    this.load.on('progress', v => bar.setSize(400 * v, 20));
    this.load.on('fileprogress', f => loadingText.setText('Loading: ' + f.key));

    this.failedKeys = new Set();
    this.load.on('loaderror', file => {
      console.warn('[Boot] FAILED:', file.key, file.src);
      this.failedKeys.add(file.key);
    });

    const base = '/assets/';

    this.load.spritesheet('player-sheet', base + 'sprites/characters/hero_spritesheet.png',
      { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('mob-slime', base + 'sprites/mobs/slime.png',
      { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('mob-goblin', base + 'sprites/mobs/goblin.png',
      { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('mob-orc', base + 'sprites/mobs/orc.png',
      { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('npc-sheet', base + 'sprites/npcs/npc_sheet.png',
      { frameWidth: 48, frameHeight: 48 });
    this.load.image('tiles', base + 'tiles/tileset.png');
    this.load.spritesheet('icons', base + 'ui/icons/icons.png',
      { frameWidth: 16, frameHeight: 16 });

    this.load.tilemapTiledJSON('map_start', '/maps/start.json');

    ['sword_hit', 'level_up', 'pickup', 'footstep'].forEach(key => {
      this.load.audio(key, base + 'audio/' + key + '.wav');
    });
  }

  create() {
    for (const key of this.failedKeys) {
      this.createFallbackAsset(key);
    }

    const critical = ['player-sheet', 'tiles', 'mob-slime', 'mob-goblin', 'mob-orc', 'npc-sheet', 'icons'];
    critical.forEach(key => {
      if (!this.textures.exists(key)) {
        console.error('[Boot] CRITICAL missing after fallback:', key);
        this.createFallbackAsset(key);
      }
    });

    if (!this.cache.tilemap.exists('map_start')) {
      console.warn('[Boot] Map not cached, generating...');
      this.generateFallbackMap();
    }

    const characterId = this.registry.get('characterId') ?? this.scene.settings.data?.characterId;
    if (characterId) {
      this.scene.start('GameScene', { characterId });
    } else {
      this.scene.start('LoginScene');
    }
  }

  createFallbackAsset(key) {
    if (this.textures.exists(key)) {
      const tex = this.textures.get(key);
      const frames = tex.frameTotal || 0;
      if (frames > 1) return;
      this.textures.remove(key);
    }

    const specs = {
      'player-sheet': { w: 192, h: 192, fw: 48, fh: 48 },
      'mob-slime': { w: 192, h: 96, fw: 48, fh: 48 },
      'mob-goblin': { w: 192, h: 192, fw: 48, fh: 48 },
      'mob-orc': { w: 192, h: 192, fw: 48, fh: 48 },
      'npc-sheet': { w: 192, h: 192, fw: 48, fh: 48 },
      'tiles': { w: 256, h: 128, fw: 32, fh: 32 },
      'icons': { w: 256, h: 128, fw: 16, fh: 16 },
    };
    const spec = specs[key] || { w: 192, h: 192, fw: 48, fh: 48 };
    const { w, h, fw, fh } = spec;
    const cols = Math.floor(w / fw);
    const rows = Math.floor(h / fh);

    try {
      const rt = this.add.renderTexture(0, 0, w, h);
      rt.setVisible(false);
      const gfx = this.add.graphics();
      gfx.setVisible(false);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * fw, y = r * fh;
          const hue = (c * 30 + r * 45) % 360;
          const color = Phaser.Display.Color.HSVToRGB(hue / 360, 0.6, 0.5);
          const isLight = (r + c) % 2 === 0;
          const baseColor = isLight ? Phaser.Display.Color.GetColor(color.r, color.g, color.b)
            : Phaser.Display.Color.GetColor(Math.floor(color.r * 0.7), Math.floor(color.g * 0.7), Math.floor(color.b * 0.7));
          gfx.fillStyle(baseColor, 1);
          gfx.fillRect(x + 1, y + 1, fw - 2, fh - 2);

          if (key === 'player-sheet' || key === 'npc-sheet') {
            gfx.fillStyle(0xffe4b5, 1);
            gfx.fillCircle(x + fw / 2, y + fh * 0.28, fw * 0.2);
            gfx.fillStyle(key === 'npc-sheet' ? 0x2850a0 : 0x8b6040, 1);
            gfx.fillRect(x + fw * 0.28, y + fh * 0.36, fw * 0.44, fh * 0.3);
            gfx.fillStyle(0x000000, 1);
            gfx.fillCircle(x + fw * 0.4, y + fh * 0.24, 2);
            gfx.fillCircle(x + fw * 0.6, y + fh * 0.24, 2);
          } else if (key === 'mob-slime') {
            gfx.fillStyle(0x44bb44, 1);
            gfx.fillEllipse(x + fw / 2, y + fh * 0.5, fw * 0.42, fh * 0.38);
            gfx.fillStyle(0xaaffaa, 1);
            gfx.fillEllipse(x + fw * 0.32, y + fh * 0.28, fw * 0.1, fh * 0.08);
            gfx.fillStyle(0x000000, 1);
            gfx.fillCircle(x + fw * 0.36, y + fh * 0.42, 2);
            gfx.fillCircle(x + fw * 0.64, y + fh * 0.42, 2);
          } else if (key.startsWith('mob-')) {
            const mobColors = { 'mob-goblin': 0x88aa22, 'mob-orc': 0x886644 };
            const mc = mobColors[key] || 0x888888;
            gfx.fillStyle(mc, 1);
            gfx.fillEllipse(x + fw / 2, y + fh * 0.55, fw * 0.38, fh * 0.28);
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(x + fw * 0.36, y + fh * 0.42, 3);
            gfx.fillCircle(x + fw * 0.64, y + fh * 0.42, 3);
            gfx.fillStyle(0x000000, 1);
            gfx.fillCircle(x + fw * 0.36, y + fh * 0.42, 1.5);
            gfx.fillCircle(x + fw * 0.64, y + fh * 0.42, 1.5);
            if (key === 'mob-orc') {
              gfx.fillStyle(0xaaaaaa, 1);
              gfx.fillRect(x + fw * 0.76, y + fh * 0.22, fw * 0.12, fh * 0.5);
            }
          } else if (key === 'icons') {
            gfx.fillStyle(0xffffff, 0.9);
            gfx.fillCircle(x + fw / 2, y + fh / 2, fw * 0.32);
          } else if (key === 'tiles') {
            const tileIdx = c + r * cols;
            const tileColors = [0x4a7a2a, 0x8b7355, 0x6b6b6b, 0x3a5a8a];
            const tc = tileColors[tileIdx % tileColors.length];
            gfx.fillStyle(tc, 1);
            gfx.fillRect(x + 1, y + 1, fw - 2, fh - 2);
          }

          gfx.lineStyle(1, 0x000000, 0.3);
          gfx.strokeRect(x, y, fw, fh);
        }
        rt.draw(gfx, 0, 0);
        gfx.clear();
      }

      const tempKey = key + '_rt';
      rt.saveTexture(tempKey);
      gfx.destroy();
      rt.destroy();

      if (!this.textures.exists(tempKey)) throw new Error('saveTexture failed');

      this.textures.remove(key);
      this.textures.addSpriteSheet(key, tempKey, { frameWidth: fw, frameHeight: fh });

      console.log('[Boot] Fallback OK:', key, rows * cols + ' frames');
    } catch (err) {
      console.error('[Boot] Fallback FAILED:', key, err.message);
      try {
        const rt2 = this.add.renderTexture(0, 0, fw, fh);
        const g2 = this.add.graphics();
        g2.fillStyle(0x888888, 1);
        g2.fillRect(0, 0, fw, fh);
        rt2.draw(g2, 0, 0);
        rt2.saveTexture(key);
        g2.destroy();
        rt2.destroy();
        const tex2 = this.textures.get(key);
        if (tex2) tex2.add(0, 0, 0, 0, fw, fh);
      } catch (e2) {
        console.error('[Boot] Last-resort fallback failed:', e2.message);
      }
    }
  }

  generateFallbackMap() {
    const cols = 30, rows = 25, tw = 32, th = 32;
    const data = Array(cols * rows).fill(0).map((_, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return 2;
      return (Math.random() > 0.9) ? 3 : 1;
    });
    const mapJSON = {
      width: cols, height: rows, tilewidth: tw, tileheight: th,
      orientation: 'orthogonal', renderorder: 'right-down',
      type: 'map', version: '1.6', infinite: false,
      tilesets: [{
        firstgid: 1, name: 'tiles', tilewidth: tw, tileheight: th,
        columns: 8, tilecount: 256, spacing: 0, margin: 0,
        imagewidth: 256, imageheight: 128,
        image: '../assets/tiles/tileset.png'
      }],
      layers: [{
        id: 1, name: 'Ground', type: 'tilelayer',
        width: cols, height: rows, x: 0, y: 0,
        opacity: 1, visible: true, data
      }]
    };
    this.cache.tilemap.add('map_start', {
      data: mapJSON,
      format: Phaser.Tilemaps.Formats.TILED_JSON
    });
  }
}
