/**
 * Generate valid placeholder PNGs for corrupt/small assets (73 bytes = invalid)
 * Uses pure Node.js - no external deps
 */
const fs = require('fs');
const path = require('path');

function crc32(buf) {
  let crc = 0xffffffff;
  const table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function adler32(buf) {
  let s1 = 1, s2 = 0;
  for (let i = 0; i < buf.length; i++) {
    s1 = (s1 + buf[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeB = Buffer.from(type);
  const crc = crc32(Buffer.concat([typeB, data]));
  const crcB = Buffer.alloc(4);
  crcB.writeUInt32BE(crc);
  return Buffer.concat([len, typeB, data, crcB]);
}

function createPNG(width, height, fillR, fillG, fillB) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = chunk('IHDR', (() => {
    const b = Buffer.alloc(13);
    b.writeUInt32BE(width, 0);
    b.writeUInt32BE(height, 4);
    b[8] = 8;
    b[9] = 2;
    b[10] = 0;
    b[11] = 0;
    b[12] = 0;
    return b;
  })());

  const raw = [];
  for (let y = 0; y < height; y++) {
    raw.push(0);
    for (let x = 0; x < width; x++) {
      const gx = Math.floor(x / 32), gy = Math.floor(y / 32);
      const border = (x % 32) < 2 || (y % 32) < 2;
      raw.push(border ? 255 : Math.min(255, fillR + (gx * 17) % 40));
      raw.push(border ? 255 : Math.min(255, fillG + (gy * 17) % 40));
      raw.push(border ? 255 : Math.min(255, fillB));
    }
  }
  const rawBuf = Buffer.from(raw);

  const deflate = require('zlib').deflateSync ? require('zlib').deflateSync(rawBuf, { level: 9 }) : rawBuf;
  const idat = chunk('IDAT', deflate);
  const iend = chunk('IEND', Buffer.alloc(0));
  return Buffer.concat([signature, ihdr, idat, iend]);
}

const placeholders = [
  { path: 'client/public/assets/tiles/tileset.png', w: 256, h: 128, r: 45, g: 120, b: 45 },
  { path: 'client/public/assets/tiles/nature_tileset.png', w: 64, h: 64, r: 45, g: 120, b: 45 },
  { path: 'client/public/assets/tiles/grass_water.png', w: 64, h: 64, r: 45, g: 120, b: 45 },
  { path: 'client/public/assets/tiles/dungeon_tileset.png', w: 64, h: 64, r: 80, g: 80, b: 80 },
  { path: 'client/public/assets/tiles/lpc_tiles.png', w: 64, h: 64, r: 60, g: 100, b: 60 },
  { path: 'client/public/assets/sprites/npcs/npc_sheet.png', w: 128, h: 128, r: 80, g: 120, b: 200 },
  { path: 'client/public/assets/ui/icons/spell_icons.png', w: 128, h: 128, r: 200, g: 180, b: 100 },
  { path: 'client/public/assets/ui/ui_pack.png', w: 64, h: 64, r: 180, g: 150, b: 50 },
  { path: 'client/public/assets/ui/borders.png', w: 64, h: 64, r: 200, g: 180, b: 100 },
  { path: 'client/public/assets/ui/portrait_frame.png', w: 64, h: 64, r: 180, g: 150, b: 50 },
  { path: 'client/public/assets/effects/hit_effects.png', w: 128, h: 32, r: 255, g: 100, b: 100 },
  { path: 'client/public/assets/effects/magic_effects.png', w: 128, h: 32, r: 100, g: 150, b: 255 },
];

placeholders.forEach(({ path: p, w, h, r, g, b }) => {
  const dir = path.dirname(p);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const buf = createPNG(w, h, r, g, b);
  fs.writeFileSync(p, buf);
  console.log('Created:', p, buf.length, 'bytes');
});
