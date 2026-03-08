/**
 * Pure Node.js procedural asset generator - no external deps.
 * PROMPT-PROCEDURAL-ART compliant: pixel art, 48×48 chars, 32×32 tiles, 16×16 icons.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function dither(n, amount = 4) {
  return Math.floor(n) + ((Math.floor(n * 8) % 8 < 4) ? 0 : amount);
}

function writePNG(width, height, getPixel) {
  function crc32(buf) {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c;
    }
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++)
      crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function chunk(type, data) {
    const typeB = Buffer.from(type, 'ascii');
    const lenB = Buffer.alloc(4);
    lenB.writeUInt32BE(data.length);
    const crcB = Buffer.alloc(4);
    crcB.writeUInt32BE(crc32(Buffer.concat([typeB, data])));
    return Buffer.concat([lenB, typeB, data, crcB]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = getPixel(x, y);
      const i = y * (1 + width * 4) + 1 + x * 4;
      raw[i] = Math.max(0, Math.min(255, r));
      raw[i + 1] = Math.max(0, Math.min(255, g));
      raw[i + 2] = Math.max(0, Math.min(255, b));
      raw[i + 3] = Math.max(0, Math.min(255, a));
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ─── HERO: distinct head, torso, legs; direction-aware; walk offset ───
function drawHero(fx, fy, fw, fh, frameCol, frameRow) {
  const dir = ['down', 'left', 'right', 'up'][frameRow % 4];
  const walkOff = Math.sin(frameCol * Math.PI / 2) * fh * 0.08;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const noise = (lx * 7 + ly * 11 + frameCol * 3) % 5 - 2;

    if (ly > fh * 0.80 && ly < fh * 0.92) {
      const dx = (lx - fw / 2) / (fw * 0.2);
      const dy = (ly - fh * 0.86) / (fh * 0.06);
      if (dx * dx + dy * dy < 1) return [0, 0, 0, 70];
    }

    const legLy = ly + walkOff, legRy = ly - walkOff;
    if (lx >= fw * 0.28 && lx < fw * 0.46 && legLy >= fh * 0.58 && legLy < fh * 0.82)
      return [dither(80 + noise), dither(50 + noise), dither(20 + noise), 255];
    if (lx >= fw * 0.54 && lx < fw * 0.72 && legRy >= fh * 0.58 && legRy < fh * 0.82)
      return [dither(80 + noise), dither(50 + noise), dither(20 + noise), 255];

    if (lx >= fw * 0.20 && lx < fw * 0.80 && ly >= fh * 0.34 && ly < fh * 0.60)
      return [dither(160 + noise), dither(100 + noise), dither(40 + noise), 255];

    if (lx >= fw * 0.08 && lx < fw * 0.24 && ly >= fh * 0.35 && ly < fh * 0.56)
      return [dither(200 + noise), dither(160 + noise), dither(120 + noise), 255];
    if (lx >= fw * 0.76 && lx < fw * 0.92 && ly >= fh * 0.35 && ly < fh * 0.56)
      return [dither(200 + noise), dither(160 + noise), dither(120 + noise), 255];

    if (lx >= fw * 0.26 && lx < fw * 0.74 && ly >= fh * 0.06 && ly < fh * 0.36) {
      if (ly < fh * 0.16) return [dither(80 + noise), dither(50 + noise), dither(20 + noise), 255];
      if (ly >= fh * 0.18 && ly < fh * 0.26) {
        if (dir === 'down' && ((lx >= fw * 0.34 && lx < fw * 0.44) || (lx >= fw * 0.54 && lx < fw * 0.64)))
          return [20, 20, 50, 255];
        if (dir === 'right' && lx >= fw * 0.54 && lx < fw * 0.66) return [20, 20, 50, 255];
        if (dir === 'left' && lx >= fw * 0.32 && lx < fw * 0.44) return [20, 20, 50, 255];
        if (dir === 'up' && ((lx >= fw * 0.36 && lx < fw * 0.46) || (lx >= fw * 0.52 && lx < fw * 0.62)))
          return [20, 20, 50, 255];
      }
      if (ly >= fh * 0.26 && ly < fh * 0.30 && lx >= fw * 0.38 && lx < fw * 0.62)
        return [dither(180 + noise), dither(100 + noise), dither(80 + noise), 255];
      return [dither(220 + noise), dither(180 + noise), dither(140 + noise), 255];
    }
    return [0, 0, 0, 0];
  };
}

// ─── SLIME: blob shape, eyes, subtle bounce ───
function drawSlime(fx, fy, fw, fh, frameCol) {
  const bounce = Math.sin(frameCol * Math.PI / 2);
  const scaleY = 1 + bounce * 0.15;
  const scaleX = 1 - bounce * 0.06;
  const squash = 1 - Math.abs(bounce) * 0.08;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];

    if (ly > fh * 0.78) {
      const dx = (lx - fw / 2) / (fw * 0.32);
      const dy = (ly - fh * 0.84) / (fh * 0.07);
      if (dx * dx + dy * dy < 1) return [0, 0, 0, 65];
    }

    const cx = fw / 2, cy = fh * 0.48 + bounce * 2;
    const bx = (lx - cx) / (fw * 0.4 * scaleX);
    const by = (ly - cy) / (fh * 0.38 * scaleY * squash);
    const dist = bx * bx + by * by;

    if (dist < 1) {
      const shade = Math.sqrt(dist);
      const r = dither(50 + shade * 25);
      const g = dither(200 - shade * 50);
      const b = dither(50 + shade * 25);

      const hlx = (lx - fw * 0.32) / (fw * 0.1);
      const hly = (ly - fh * 0.26) / (fh * 0.08);
      if (hlx * hlx + hly * hly < 1) return [200, 255, 200, 255];

      const eyeLx = (lx - fw * 0.36) / (fw * 0.06);
      const eyeRx = (lx - fw * 0.64) / (fw * 0.06);
      const eyeY = (ly - fh * 0.42) / (fh * 0.07);
      if (eyeLx * eyeLx + eyeY * eyeY < 1) return [15, 15, 25, 255];
      if (eyeRx * eyeRx + eyeY * eyeY < 1) return [15, 15, 25, 255];

      return [r, g, b, 245];
    }
    return [0, 0, 0, 0];
  };
}

// ─── GOBLIN: humanoid, green skin, weapon silhouette ───
function drawGoblin(fx, fy, fw, fh, frameCol) {
  const walkOff = Math.sin(frameCol * Math.PI / 2) * fh * 0.06;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const noise = (lx + ly * 5) % 4 - 2;

    const legLy = ly + walkOff, legRy = ly - walkOff;
    if (lx >= fw * 0.26 && lx < fw * 0.44 && legLy >= fh * 0.60 && legLy < fh * 0.86)
      return [dither(100 + noise), dither(80 + noise), dither(20 + noise), 255];
    if (lx >= fw * 0.56 && lx < fw * 0.74 && legRy >= fh * 0.60 && legRy < fh * 0.86)
      return [dither(100 + noise), dither(80 + noise), dither(20 + noise), 255];

    if (lx >= fw * 0.18 && lx < fw * 0.82 && ly >= fh * 0.36 && ly < fh * 0.66)
      return [dither(70 + noise), dither(115 + noise), dither(45 + noise), 255];

    if (lx >= fw * 0.72 && lx < fw * 0.84 && ly >= fh * 0.28 && ly < fh * 0.72)
      return [dither(170 + noise), dither(165 + noise), dither(185 + noise), 255];

    if (lx >= fw * 0.22 && lx < fw * 0.78 && ly >= fh * 0.04 && ly < fh * 0.40) {
      if ((lx < fw * 0.26 || lx > fw * 0.74) && ly < fh * 0.24)
        return [dither(75 + noise), dither(110 + noise), dither(35 + noise), 255];
      if (ly >= fh * 0.16 && ly < fh * 0.24)
        if ((lx >= fw * 0.32 && lx < fw * 0.42) || (lx >= fw * 0.56 && lx < fw * 0.66))
          return [230, 30, 30, 255];
      return [dither(95 + noise), dither(145 + noise), dither(55 + noise), 255];
    }
    return [0, 0, 0, 0];
  };
}

// ─── ORC: massive, armored, weapon (axe) ───
function drawOrc(fx, fy, fw, fh, frameCol) {
  const walkOff = Math.sin(frameCol * Math.PI / 2) * fh * 0.05;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const noise = (lx * 3 + ly * 7) % 5 - 2;

    const legLy = ly + walkOff, legRy = ly - walkOff;
    if (lx >= fw * 0.20 && lx < fw * 0.44 && legLy >= fh * 0.56 && legLy < fh * 0.86)
      return [dither(58 + noise), dither(38 + noise), dither(18 + noise), 255];
    if (lx >= fw * 0.56 && lx < fw * 0.80 && legRy >= fh * 0.56 && legRy < fh * 0.86)
      return [dither(58 + noise), dither(38 + noise), dither(18 + noise), 255];

    if (lx >= fw * 0.12 && lx < fw * 0.88 && ly >= fh * 0.32 && ly < fh * 0.62)
      return [dither(78 + noise), dither(58 + noise), dither(28 + noise), 255];

    if (lx >= fw * 0.04 && lx < fw * 0.24 && ly >= fh * 0.30 && ly < fh * 0.50)
      return [dither(95 + noise), dither(95 + noise), dither(115 + noise), 255];
    if (lx >= fw * 0.76 && lx < fw * 0.96 && ly >= fh * 0.30 && ly < fh * 0.50)
      return [dither(95 + noise), dither(95 + noise), dither(115 + noise), 255];

    if (lx >= fw * 0.76 && lx < fw * 0.96 && ly >= fh * 0.18 && ly < fh * 0.68) {
      if (ly < fh * 0.34) return [dither(185 + noise), dither(165 + noise), dither(45 + noise), 255];
      return [dither(118 + noise), dither(78 + noise), dither(38 + noise), 255];
    }

    if (lx >= fw * 0.20 && lx < fw * 0.80 && ly >= fh * 0.02 && ly < fh * 0.36) {
      if (ly > fh * 0.26 && (lx < fw * 0.32 || lx > fw * 0.68))
        return [dither(218 + noise), dither(208 + noise), dither(178 + noise), 255];
      if (ly >= fh * 0.12 && ly < fh * 0.22)
        if ((lx >= fw * 0.30 && lx < fw * 0.44) || (lx >= fw * 0.54 && lx < fw * 0.68))
          return [205, 185, 25, 255];
      return [dither(118 + noise), dither(88 + noise), dither(48 + noise), 255];
    }
    return [0, 0, 0, 0];
  };
}

// ─── NPC: robed merchant/guard ───
function drawNPC(fx, fy, fw, fh, frameCol, frameRow) {
  const walkOff = Math.sin(frameCol * Math.PI / 2) * fh * 0.05;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const noise = (lx + ly) % 3 - 1;

    const legLy = ly + walkOff, legRy = ly - walkOff;
    if (lx >= fw * 0.28 && lx < fw * 0.46 && legLy >= fh * 0.56 && legLy < fh * 0.82)
      return [dither(45 + noise), dither(85 + noise), dither(165 + noise), 255];
    if (lx >= fw * 0.54 && lx < fw * 0.72 && legRy >= fh * 0.56 && legRy < fh * 0.82)
      return [dither(45 + noise), dither(85 + noise), dither(165 + noise), 255];

    if (lx >= fw * 0.16 && lx < fw * 0.84 && ly >= fh * 0.30 && ly < fh * 0.82)
      return [dither(38 + noise), dither(78 + noise), dither(158 + noise), 255];
    if (lx >= fw * 0.16 && lx < fw * 0.84 && ly >= fh * 0.52 && ly < fh * 0.60)
      return [dither(178 + noise), dither(148 + noise), dither(38 + noise), 255];

    if (lx >= fw * 0.26 && lx < fw * 0.74 && ly >= fh * 0.04 && ly < fh * 0.34) {
      if (ly < fh * 0.12) return [dither(198 + noise), dither(158 + noise), dither(78 + noise), 255];
      if (ly >= fh * 0.16 && ly < fh * 0.24)
        if ((lx >= fw * 0.34 && lx < fw * 0.44) || (lx >= fw * 0.54 && lx < fw * 0.64))
          return [28, 28, 58, 255];
      return [dither(218 + noise), dither(178 + noise), dither(138 + noise), 255];
    }
    if (lx >= fw * 0.06 && lx < fw * 0.18 && ly >= fh * 0.38 && ly < fh * 0.62)
      return [dither(238 + noise), dither(218 + noise), dither(158 + noise), 255];
    return [0, 0, 0, 0];
  };
}

// ─── TILESET: grass, dirt, stone, water, sand; seamless; noise ───
function drawTileset(fx, fy, fw, fh, col, row) {
  const tileIdx = col + row * 8;
  const tileType = tileIdx % 8;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const n = ((lx * 5 + ly * 7) % 11) - 5;
    const noise = n;
    switch (tileType) {
      case 0: case 1: case 2: {
        const blade = (lx * 3 + ly * 2) % 6 === 0 && lx > 2 && lx < fw - 3 && ly > 2 && ly < fh - 4;
        if (blade) return [dither(45 + noise), dither(135 + noise), dither(35 + noise), 255];
        return [dither(55 + noise), dither(128 + noise), dither(42 + noise), 255];
      }
      case 3:
        return [dither(155 + noise), dither(118 + noise), dither(72 + noise), 255];
      case 4:
        const s = dither(95 + noise);
        return [s, s, dither(s + 8), 255];
      case 5:
        const wave = Math.sin((lx + ly * 0.5) * 0.4) * 12;
        return [22, dither(85 + wave), dither(165 + wave), 215];
      case 6:
        return [dither(195 + noise), dither(175 + noise), dither(95 + noise), 255];
      case 7:
        const ds = dither(58 + noise);
        return [ds, dither(ds - 6), dither(ds - 12), 255];
      default:
        return [dither(78 + noise), dither(118 + noise), dither(58 + noise), 255];
    }
  };
}

// ─── ICONS: distinct geometric symbols per type ───
function drawIcons(fx, fy, fw, fh, col, row) {
  const iconType = (col + row * 16) % 12;
  const colors = [
    [210, 45, 45], [45, 95, 210], [45, 185, 45], [210, 155, 45],
    [155, 45, 210], [210, 210, 45], [95, 210, 210], [210, 95, 45],
    [75, 75, 75], [220, 220, 220], [45, 155, 45], [210, 45, 95]
  ];
  const [r, g, b] = colors[iconType];
  const cx = fw / 2, cy = fh / 2;
  return (px, py) => {
    const lx = px - fx, ly = py - fy;
    if (lx < 0 || lx >= fw || ly < 0 || ly >= fh) return [0, 0, 0, 0];
    const dx = lx - cx, dy = ly - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > fw * 0.46) return [0, 0, 0, 0];
    if (dist > fw * 0.40 && dist <= fw * 0.46) return [r, g, b, 220];

    switch (iconType) {
      case 0:
        if (Math.abs(dx - dy) < 1.2 && dist < fw * 0.38) return [r, g, b, 255];
        if (Math.abs(dx + dy) < 1.2 && dist < fw * 0.38) return [r, g, b, 255];
        break;
      case 1:
        if (dist < fw * 0.12) return [255, 255, 255, 220];
        if (dist < fw * 0.28) return [r, g, b, 240];
        break;
      case 2:
        if ((Math.abs(dx) < fw * 0.12 || Math.abs(dy) < fw * 0.12) && dist < fw * 0.36)
          return [r, g, b, 255];
        break;
      case 3:
        if (dist < fw * 0.22) return [r, g, b, 240];
        break;
      case 4:
        const star = Math.abs(dx) + Math.abs(dy);
        if (star < fw * 0.28) return [r, g, b, 240];
        break;
      case 5:
        if (Math.abs(dx) < fw * 0.25 && Math.abs(dy) < fw * 0.25) return [r, g, b, 240];
        break;
      case 6:
        if (dist < fw * 0.26 && ly < cy + 2) return [r, g, b, 240];
        break;
      case 7:
        if (Math.abs(dx) < fw * 0.2 && dy > -fw * 0.1) return [r, g, b, 240];
        break;
      default:
        if (dist < fw * 0.30) return [r, g, b, 240];
    }
    return [0, 0, 0, 0];
  };
}

function buildSpritesheet(cols, rows, fw, fh, drawFrame) {
  const W = cols * fw, H = rows * fh;
  return writePNG(W, H, (px, py) => {
    const col = Math.floor(px / fw);
    const row = Math.floor(py / fh);
    const fx = col * fw, fy = row * fh;
    return drawFrame(fx, fy, fw, fh, col, row)(px, py);
  });
}

function generateWAV(freq, duration, outputPath) {
  const sr = 44100, ns = Math.floor(sr * duration);
  const buf = Buffer.alloc(44 + ns * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + ns * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(ns * 2, 40);
  for (let i = 0; i < ns; i++) {
    const t = i / sr, env = Math.exp(-t * 8);
    const s = Math.sin(2 * Math.PI * freq * t) * env * 0.5;
    const chirp = Math.sin(2 * Math.PI * (freq * 2) * (t * 0.3)) * env * 0.3;
    buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.floor((s + chirp) * 32767))), 44 + i * 2);
  }
  fs.writeFileSync(outputPath, buf);
}

const ASSETS = 'client/public/assets';
[`${ASSETS}/sprites/characters`, `${ASSETS}/sprites/mobs`, `${ASSETS}/sprites/npcs`,
  `${ASSETS}/tiles`, `${ASSETS}/ui/icons`, `${ASSETS}/effects`, `${ASSETS}/audio`,
  'client/public/maps'
].forEach(d => fs.mkdirSync(d, { recursive: true }));

const assets = [
  { path: `${ASSETS}/sprites/characters/hero_spritesheet.png`, cols: 4, rows: 4, fw: 48, fh: 48, draw: drawHero },
  { path: `${ASSETS}/sprites/mobs/slime.png`, cols: 4, rows: 2, fw: 48, fh: 48, draw: (fx, fy, fw, fh, col, row) => drawSlime(fx, fy, fw, fh, col) },
  { path: `${ASSETS}/sprites/mobs/goblin.png`, cols: 4, rows: 4, fw: 48, fh: 48, draw: drawGoblin },
  { path: `${ASSETS}/sprites/mobs/orc.png`, cols: 4, rows: 4, fw: 48, fh: 48, draw: drawOrc },
  { path: `${ASSETS}/sprites/npcs/npc_sheet.png`, cols: 4, rows: 4, fw: 48, fh: 48, draw: drawNPC },
  { path: `${ASSETS}/tiles/tileset.png`, cols: 8, rows: 4, fw: 32, fh: 32, draw: drawTileset },
  { path: `${ASSETS}/ui/icons/icons.png`, cols: 16, rows: 8, fw: 16, fh: 16, draw: drawIcons },
];

console.log('Generating procedural assets (PROMPT-PROCEDURAL-ART)...\n');
for (const a of assets) {
  const buf = buildSpritesheet(a.cols, a.rows, a.fw, a.fh, a.draw);
  if (buf[0] !== 0x89 || buf[1] !== 0x50) {
    console.error('ERROR: Invalid PNG for', a.path);
    continue;
  }
  fs.writeFileSync(a.path, buf);
  console.log('  ✓', path.basename(a.path), a.cols * a.fw + 'x' + a.rows * a.fh + 'px');
}

console.log('\nGenerating audio...');
generateWAV(440, 0.15, `${ASSETS}/audio/sword_hit.wav`);
generateWAV(880, 0.5, `${ASSETS}/audio/level_up.wav`);
generateWAV(660, 0.08, `${ASSETS}/audio/pickup.wav`);
generateWAV(200, 0.06, `${ASSETS}/audio/footstep.wav`);
console.log('  ✓ Audio files');

const manifest = {};
assets.forEach(a => {
  manifest[path.basename(a.path)] = { cols: a.cols, rows: a.rows, frameWidth: a.fw, frameHeight: a.fh };
});
fs.writeFileSync(`${ASSETS}/asset-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('\n✅ All assets generated. Run: npm run client');
