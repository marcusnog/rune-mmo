/**
 * MinimapPanel - Square minimap, zoom +/-, player/mob/NPC dots
 * WoW-style square with ornate borders
 */
const MM_SIZE = 140;
const GAME_WIDTH = 1280;

export class MinimapPanel {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.x = config.x ?? GAME_WIDTH - 100;
    this.y = config.y ?? 70;
    this.size = config.size ?? MM_SIZE;
    this.zoom = config.zoom ?? 1;
    this.mapData = null;
    this.entities = [];

    this.create();
  }

  create() {
    const half = this.size / 2;
    this.panel = this.scene.add.rectangle(this.x, this.y, this.size + 12, this.size + 12, 0x0a0a0a, 0.95);
    this.panel.setStrokeStyle(2, 0xc8a84b);
    this.panel.setScrollFactor(0);

    this.minimapBg = this.scene.add.rectangle(this.x, this.y, this.size, this.size, 0x0a140a, 0.95);
    this.minimapBg.setStrokeStyle(1, 0x4a3728);
    this.minimapBg.setScrollFactor(0);

    this.minimapGraphics = this.scene.add.graphics();
    this.minimapGraphics.setScrollFactor(0);

    this.playerDot = this.scene.add.circle(this.x, this.y, 4, 0x4488ff);
    this.playerDot.setScrollFactor(0);
    this.playerDot.visible = false;

    this.btnPlus = this.scene.add.rectangle(this.x + half + 4, this.y - half - 12, 20, 16, 0x2a2a2a, 1);
    this.btnPlus.setStrokeStyle(1, 0xc8a84b);
    this.btnPlus.setScrollFactor(0);
    this.btnPlus.setInteractive();
    this.scene.add.text(this.x + half + 4, this.y - half - 12, '+', { fontSize: '10px', color: '#c8a84b', fontFamily: 'Press Start 2P' }).setOrigin(0.5).setScrollFactor(0);
    this.btnPlus.on('pointerdown', () => { this.zoom = Math.min(2, this.zoom + 0.2); });

    this.btnMinus = this.scene.add.rectangle(this.x + half + 4, this.y + half + 12, 20, 16, 0x2a2a2a, 1);
    this.btnMinus.setStrokeStyle(1, 0xc8a84b);
    this.btnMinus.setScrollFactor(0);
    this.btnMinus.setInteractive();
    this.scene.add.text(this.x + half + 4, this.y + half + 12, '-', { fontSize: '10px', color: '#c8a84b', fontFamily: 'Press Start 2P' }).setOrigin(0.5).setScrollFactor(0);
    this.btnMinus.on('pointerdown', () => { this.zoom = Math.max(0.5, this.zoom - 0.2); });
  }

  setMapData(data) {
    this.mapData = data;
    if (!data?.collisionMap) return;
    this.minimapGraphics.clear();
    const { mapWidth, mapHeight, tileWidth, tileHeight, collisionMap } = data;
    const scaleX = (this.size / (mapWidth * tileWidth)) * this.zoom;
    const scaleY = (this.size / (mapHeight * tileHeight)) * this.zoom;
    const ox = this.x - this.size / 2;
    const oy = this.y - this.size / 2;

    for (let y = 0; y < mapHeight; y++) {
      for (let x = 0; x < mapWidth; x++) {
        const coll = collisionMap[y]?.[x] ?? 0;
        const color = coll === 0 ? 0x1e3d1a : 0x3a2a20;
        this.minimapGraphics.fillStyle(color, 1);
        this.minimapGraphics.fillRect(ox + x * tileWidth * scaleX, oy + y * tileHeight * scaleY, Math.ceil(tileWidth * scaleX) + 1, Math.ceil(tileHeight * scaleY) + 1);
      }
    }
  }

  updatePlayerPosition(worldX, worldY) {
    if (!this.mapData) return;
    this.playerDot.visible = true;
    const { mapWidth, mapHeight, tileWidth, tileHeight } = this.mapData;
    const scaleX = (this.size / (mapWidth * tileWidth)) * this.zoom;
    const scaleY = (this.size / (mapHeight * tileHeight)) * this.zoom;
    const ox = this.x - this.size / 2;
    const oy = this.y - this.size / 2;
    this.playerDot.setPosition(ox + worldX * scaleX, oy + worldY * scaleY);
  }

  destroy() {
    this.panel?.destroy();
    this.minimapBg?.destroy();
    this.minimapGraphics?.destroy();
    this.playerDot?.destroy();
    this.btnPlus?.destroy();
    this.btnMinus?.destroy();
  }
}
