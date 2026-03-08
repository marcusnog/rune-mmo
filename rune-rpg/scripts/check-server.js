#!/usr/bin/env node
/** Check if the Rune RPG server is running (npm run check) */
fetch('http://localhost:3000/health')
  .then((r) => r.json())
  .then((d) => {
    console.log('OK:', d);
    process.exit(0);
  })
  .catch((e) => {
    console.error('Servidor offline:', e.message);
    process.exit(1);
  });
