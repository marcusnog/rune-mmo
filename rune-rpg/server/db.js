import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, 'rune-rpg-data.json');

let data = {
  users: [],
  characters: [],
  nextUserId: 1,
  nextCharId: 1
};

if (existsSync(dbPath)) {
  try {
    data = JSON.parse(readFileSync(dbPath, 'utf8'));
  } catch {}
}

function save() {
  writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

const db = {
  prepare(sql) {
    const stmt = sql.trim().toUpperCase();
    return {
      run(...params) {
        if (stmt.startsWith('INSERT INTO USERS')) {
          if (data.users.some(u => u.username === params[0])) {
            const err = new Error('UNIQUE');
            err.code = 'SQLITE_CONSTRAINT_UNIQUE';
            throw err;
          }
          const id = data.nextUserId++;
          data.users.push({
            id,
            username: params[0],
            password_hash: params[1],
            created_at: new Date().toISOString()
          });
          save();
          return { lastInsertRowid: id };
        }
        if (stmt.startsWith('INSERT INTO CHARACTERS')) {
          if (data.characters.some(c => c.user_id === params[0] && c.name === params[1])) {
            const err = new Error('UNIQUE');
            err.code = 'SQLITE_CONSTRAINT_UNIQUE';
            throw err;
          }
          const id = data.nextCharId++;
          data.characters.push({
            id,
            user_id: params[0],
            name: params[1],
            race: params[2],
            class: params[3],
            sprite_key: params[4] || 'player-sheet',
            hp: params[5],
            max_hp: params[6],
            mana: params[7],
            max_mana: params[8],
            inventory_json: '[]',
            quest_progress_json: '{}',
            map_id: 'start',
            x: 176,
            y: 176,
            level: 1,
            xp: 0,
            gold: 100,
            created_at: new Date().toISOString()
          });
          save();
          return { lastInsertRowid: id };
        }
        if (stmt.startsWith('UPDATE CHARACTERS')) {
          const char = data.characters.find(c => c.id === params[params.length - 1]);
          if (char) {
            char.hp = params[0];
            char.mana = params[1];
            char.inventory_json = params[2];
            if (params.length >= 11) {
              char.quest_progress_json = params[3] || '{}';
              char.map_id = params[4];
              char.x = params[5];
              char.y = params[6];
              char.level = params[7];
              char.xp = params[8];
              char.gold = params[9];
            } else {
              char.map_id = params[3];
              char.x = params[4];
              char.y = params[5];
              if (params.length >= 10) {
                char.level = params[6];
                char.xp = params[7];
                char.gold = params[8];
              }
            }
            save();
          }
          return {};
        }
        return {};
      },
      get(...params) {
        if (stmt.includes('SELECT') && stmt.includes('FROM USERS') && stmt.includes('USERNAME')) {
          return data.users.find(u => u.username === params[0]);
        }
        if (stmt.includes('SELECT') && stmt.includes('FROM USERS') && stmt.includes('USERNAME')) {
          const u = data.users.find(u => u.username === params[0]);
          return u ? { id: u.id, password_hash: u.password_hash } : undefined;
        }
        if (stmt.includes('SELECT') && stmt.includes('FROM CHARACTERS') && params.length === 2) {
          return data.characters.find(c => c.id === params[0] && c.user_id === params[1]);
        }
        if (stmt.includes('SELECT') && stmt.includes('FROM CHARACTERS')) {
          return data.characters.find(c => c.id === params[0]);
        }
        return undefined;
      },
      all(...params) {
        if (stmt.includes('FROM CHARACTERS') && stmt.includes('USER_ID')) {
          return data.characters.filter(c => c.user_id === params[0]);
        }
        return [];
      }
    };
  }
};

export default db;
