/**
 * MapLoader - Loads maps in Tiled JSON format.
 * Key must be 'map_start' everywhere. Tileset texture key is 'tiles'.
 */
export default class MapLoader {
  constructor(scene) {
    this.scene = scene;
    this.map = null;
    this.layers = {};
  }

  load(mapKey = 'map_start') {
    const scene = this.scene;

    if (!scene.cache.tilemap.exists(mapKey)) {
      console.error('[MapLoader]', mapKey, 'not in cache.');
      this.createFallbackWorld();
      return this._fallbackReturn();
    }

    this.map = scene.make.tilemap({ key: mapKey });
    const map = this.map;

    const tilesetName = map.tilesets[0]?.name || 'tiles';
    const textureKey = 'tiles';

    if (!scene.textures.exists(textureKey)) {
      console.error('[MapLoader] Texture missing:', textureKey);
      this.createFallbackWorld();
      return this._fallbackReturn();
    }

    const tileset = map.addTilesetImage(tilesetName, textureKey);
    if (!tileset) {
      console.error('[MapLoader] addTilesetImage failed:', tilesetName, textureKey);
      this.createFallbackWorld();
      return this._fallbackReturn();
    }

    const layerNames = map.layers.map(l => l.name);

    if (layerNames.includes('Ground')) {
      this.layers.ground = map.createLayer('Ground', tileset, 0, 0);
      this.layers.ground?.setDepth(0);
    } else if (map.layers.length > 0) {
      const firstTileLayer = map.layers.find(l => l.type === 'tilelayer');
      if (firstTileLayer) {
        this.layers.ground = map.createLayer(firstTileLayer.name, tileset, 0, 0);
        this.layers.ground?.setDepth(0);
      }
    }

    const tw = map.tileWidth || 32;
    const th = map.tileHeight || 32;
    const w = map.width || 40;
    const h = map.height || 30;

    const cached = scene.cache.tilemap.get(mapKey);
    let json = cached?.data || cached || {};
    if (typeof json.layers === 'undefined' && map.layers) {
      json = { layers: map.layers.map(l => ({ name: l.name, type: l.type, objects: l.objects })), properties: [] };
    }
    const groundLayer = map.getLayer('Ground') || map.layers[0];
    const flatData = groundLayer?.layer?.data
      ? (() => { const d = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.push(groundLayer.layer.data[y]?.[x]?.index ?? 0); return d; })()
      : (json.layers?.find(l => l.name === 'Ground')?.data || []);

    const collisionMap = [];
    for (let y = 0; y < h; y++) {
      collisionMap[y] = [];
      for (let x = 0; x < w; x++) {
        let coll = 0;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) coll = 1;
        else {
          const idx = y * w + x;
          const gid = flatData[idx] || 0;
          if (gid === 5) coll = 1;
        }
        collisionMap[y][x] = coll;
      }
    }

    const spawns = [];
    const npcs = [];
    const objLayerNames = map.getObjectLayerNames ? map.getObjectLayerNames() : ['Spawns', 'NPCs', 'Objects'];
    for (const layerName of objLayerNames) {
      const objLayer = map.getObjectLayer ? map.getObjectLayer(layerName) : null;
      const objs = objLayer?.objects || json.layers?.find(l => l.name === layerName)?.objects || [];
      const name = (layerName || '').toLowerCase();
      for (const obj of objs) {
        const tx = Math.floor((obj.x || 0) / tw);
        const ty = Math.floor((obj.y || 0) / th);
        const props = (obj.properties || []).reduce((a, p) => { a[p.name] = p.value; return a; }, {});
        if (name.includes('spawn')) {
          spawns.push({ x: tx, y: ty, mobType: props.mobType || 'slime', maxCount: parseInt(props.maxCount) || 3 });
        } else if (name.includes('npc')) {
          npcs.push({ x: tx, y: ty, npcId: props.npcId || obj.name || 'npc' });
        }
      }
    }
    if (spawns.length === 0 && npcs.length === 0 && json.layers) {
      for (const layer of json.layers) {
        if (layer.type !== 'objectgroup' || !layer.objects) continue;
        const name = (layer.name || '').toLowerCase();
        for (const obj of layer.objects) {
          const tx = Math.floor((obj.x || 0) / tw);
          const ty = Math.floor((obj.y || 0) / th);
          const props = (obj.properties || []).reduce((a, p) => { a[p.name] = p.value; return a; }, {});
          if (name.includes('spawn')) spawns.push({ x: tx, y: ty, mobType: props.mobType || 'slime', maxCount: parseInt(props.maxCount) || 3 });
          else if (name.includes('npc')) npcs.push({ x: tx, y: ty, npcId: props.npcId || obj.name || 'npc' });
        }
      }
    }

    const props = json.properties || [];
    const getProp = (n) => (props.find(p => p.name === n) || {}).value;
    const mapData = json;
    const spawnX = parseInt(getProp('spawnX')) || 5;
    const spawnY = parseInt(getProp('spawnY')) || 5;

    scene.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    scene.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);

    return {
      mapLayer: null,
      collisionMap,
      width: w,
      height: h,
      tileWidth: tw,
      tileHeight: th,
      spawnX,
      spawnY,
      portals: [],
      spawns,
      npcs,
      mapData: mapData || {}
    };
  }

  _fallbackReturn() {
    const scene = this.scene;
    const w = 40, h = 30, tw = 32, th = 32;
    const collisionMap = [];
    for (let y = 0; y < h; y++) {
      collisionMap[y] = [];
      for (let x = 0; x < w; x++) {
        collisionMap[y][x] = (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? 1 : 0;
      }
    }
    return {
      mapLayer: null,
      collisionMap,
      width: w,
      height: h,
      tileWidth: tw,
      tileHeight: th,
      spawnX: 5,
      spawnY: 5,
      portals: [],
      spawns: [],
      npcs: [],
      mapData: {}
    };
  }

  getObjectLayer(name) {
    return this.map?.getObjectLayer(name);
  }

  getCollisionLayer() {
    return this.layers.objects || null;
  }

  createFallbackWorld() {
    const scene = this.scene;
    const W = 1280, H = 960, T = 32;
    for (let y = 0; y < H; y += T) {
      for (let x = 0; x < W; x += T) {
        const color = ((x / T + y / T) % 2 === 0) ? 0x2d6020 : 0x3a7a28;
        scene.add.rectangle(x + T / 2, y + T / 2, T - 1, T - 1, color).setDepth(-10);
      }
    }
    scene.physics.world.setBounds(0, 0, W, H);
    scene.cameras.main.setBounds(0, 0, W, H);
  }
}
