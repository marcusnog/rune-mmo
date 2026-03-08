const fs = require('fs');
const path = require('path');

const boot = fs.readFileSync('client/src/scenes/BootScene.js', 'utf8');
const paths = [];
const re1 = /this\.load\.\w+\([^,)]+,\s*[`'"]([^`'"]+)[`'"]/g;
const re2 = /this\.load\.tilemapTiledJSON\([^,]+,\s*[`'"]([^`'"]+)[`'"]/g;
let m;
while ((m = re1.exec(boot)) !== null) paths.push(m[1].replace(/\$\{base\}/g, '/assets/'));
while ((m = re2.exec(boot)) !== null) paths.push(m[1]);

const seen = new Set();
const unique = paths.filter(p => { if (seen.has(p)) return false; seen.add(p); return true; });

console.log('=== ASSET AUDIT ===');
const publicDir = 'client/public';
unique.forEach(p => {
  const rel = p.replace(/^\//, '').replace(/^assets\//, 'assets/');
  const fullPath = path.join(publicDir, rel);
  const exists = fs.existsSync(fullPath);
  const stat = exists ? fs.statSync(fullPath) : null;
  const size = stat ? stat.size : 0;
  const suspicious = size > 0 && size < 200 ? ' (SUSPICIOUS-small)' : '';
  console.log(exists ? 'EXISTS' : 'MISSING', p, exists ? size + 'b' + suspicious : '-> ' + fullPath);
});
