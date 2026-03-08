/**
 * Asset download/generation script for Rune RPG
 * Generates valid PNG spritesheets and WAV audio - no external downloads
 */
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS_DIR = path.join(__dirname, '../client/public/assets');
const MAPS_DIR = path.join(__dirname, '../client/public/maps');

const dirs = [
  path.join(ASSETS_DIR, 'sprites/characters'),
  path.join(ASSETS_DIR, 'sprites/mobs'),
  path.join(ASSETS_DIR, 'sprites/npcs'),
  path.join(ASSETS_DIR, 'tiles'),
  path.join(ASSETS_DIR, 'ui'),
  path.join(ASSETS_DIR, 'ui/icons'),
  path.join(ASSETS_DIR, 'effects'),
  path.join(ASSETS_DIR, 'audio'),
  MAPS_DIR,
];
dirs.forEach(d => fs.mkdirSync(d, { recursive: true }));

function crc32(data) {
  let crc = -1;
  const table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  for (let i = 0; i < data.length; i++) {
    crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const chunk = Buffer.concat([
    Buffer.from(type, 'ascii'),
    data || Buffer.alloc(0)
  ]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(chunk.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(chunk), 0);
  return Buffer.concat([len, chunk, crc]);
}

function generatePNG(width, height, frameW, frameH, colors) {
  const [r, g, b] = colors.baseColor || [128, 128, 128];
  const raw = Buffer.alloc((width * height * 4) + height);
  let offset = 0;
  const cols = Math.floor(width / frameW);
  const rows = Math.floor(height / frameH);

  for (let py = 0; py < height; py++) {
    raw[offset++] = 0;
    for (let px = 0; px < width; px++) {
      const cellX = Math.floor(px / frameW);
      const cellY = Math.floor(py / frameH);
      const bright = ((cellX + cellY) % 2 === 0) ? 1.0 : 0.75;
      const isChar = colors.type === 'spritesheet' || colors.type === 'icons';
      const inFace = isChar && (px % frameW > frameW * 0.25 && px % frameW < frameW * 0.75) &&
        (py % frameH > frameH * 0.25 && py % frameH < frameH * 0.55);

      let nr = Math.floor(r * bright), ng = Math.floor(g * bright), nb = Math.floor(b * bright);
      if (inFace) {
        nr = Math.min(255, nr + 80);
        ng = Math.min(255, ng + 80);
        nb = Math.min(255, nb + 80);
      }
      raw[offset++] = nr;
      raw[offset++] = ng;
      raw[offset++] = nb;
      raw[offset++] = 255;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND')
  ]);
  return png;
}

function generateWAV(freq, durationSec, outputPath) {
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t * 8);
    const sample = Math.sin(2 * Math.PI * freq * t) * env * 32767;
    buffer.writeInt16LE(Math.max(-32768, Math.min(32767, Math.floor(sample))), 44 + i * 2);
  }
  fs.writeFileSync(outputPath, buffer);
  console.log('  Generated audio:', path.basename(outputPath));
}

const required = {
  [path.join(ASSETS_DIR, 'sprites/characters/hero_spritesheet.png')]: { w: 192, h: 192, fw: 48, fh: 48, type: 'spritesheet', baseColor: [139, 94, 43] },
  [path.join(ASSETS_DIR, 'sprites/mobs/slime.png')]: { w: 192, h: 192, fw: 48, fh: 48, type: 'spritesheet', baseColor: [68, 180, 68] },
  [path.join(ASSETS_DIR, 'sprites/mobs/goblin.png')]: { w: 192, h: 192, fw: 48, fh: 48, type: 'spritesheet', baseColor: [180, 140, 40] },
  [path.join(ASSETS_DIR, 'sprites/mobs/orc.png')]: { w: 192, h: 192, fw: 48, fh: 48, type: 'spritesheet', baseColor: [160, 80, 80] },
  [path.join(ASSETS_DIR, 'sprites/npcs/npc_sheet.png')]: { w: 192, h: 192, fw: 48, fh: 48, type: 'spritesheet', baseColor: [80, 120, 200] },
  [path.join(ASSETS_DIR, 'tiles/tileset.png')]: { w: 256, h: 128, fw: 32, fh: 32, type: 'tileset', baseColor: [60, 120, 60] },
  [path.join(ASSETS_DIR, 'ui/icons/icons.png')]: { w: 256, h: 256, fw: 16, fh: 16, type: 'icons', baseColor: [200, 168, 80] },
};

function main() {
  console.log('Rune RPG - Asset Generation\n');

  for (const [filePath, config] of Object.entries(required)) {
    const valid = fs.existsSync(filePath) && fs.statSync(filePath).size > 100;
    let buf;
    if (valid) {
      buf = fs.readFileSync(filePath);
      if (buf[0] === 0x89 && buf[1] === 0x50) {
        const w = buf.readUInt32BE(16);
        const h = buf.readUInt32BE(20);
        console.log('  OK', path.basename(filePath), w + 'x' + h + 'px');
        continue;
      }
    }
    console.log('  Generating', path.basename(filePath));
    const png = generatePNG(config.w, config.h, config.fw, config.fh, config);
    fs.writeFileSync(filePath, png);
  }

  generateWAV(440, 0.15, path.join(ASSETS_DIR, 'audio/sword_hit.wav'));
  generateWAV(880, 0.5, path.join(ASSETS_DIR, 'audio/level_up.wav'));
  generateWAV(660, 0.1, path.join(ASSETS_DIR, 'audio/pickup.wav'));
  generateWAV(220, 0.08, path.join(ASSETS_DIR, 'audio/footstep.wav'));

  const report = {};
  for (const filePath of Object.keys(required)) {
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf[0] === 0x89) {
        report[path.basename(filePath)] = {
          width: buf.readUInt32BE(16),
          height: buf.readUInt32BE(20)
        };
      }
    }
  }
  fs.writeFileSync(
    path.join(ASSETS_DIR, 'asset-manifest.json'),
    JSON.stringify(report, null, 2)
  );
  console.log('\nAsset manifest saved. Run: npm run client');
}

main();
