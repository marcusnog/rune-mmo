import { Router } from 'express';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { JWT_SECRET } from './auth.js';

const router = Router();

const RACE_BONUSES = {
  humano: { hp: 10, mana: 5 },
  elfo: { hp: -5, mana: 20 },
  anao: { hp: 20, mana: 0 },
  orc: { hp: 15, mana: 0 }
};

const CLASS_BASES = {
  guerreiro: { hp: 120, mana: 20 },
  mago: { hp: 70, mana: 80 },
  ladino: { hp: 90, mana: 40 },
  clerigo: { hp: 85, mana: 60 }
};

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }
  try {
    const token = auth.slice(7);
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
}

router.get('/', authMiddleware, (req, res) => {
  const chars = db.prepare(
    'SELECT id, name, race, class, sprite_key, hp, max_hp, mana, max_mana, inventory_json, map_id, x, y, level, xp, gold FROM characters WHERE user_id = ?'
  ).all(req.user.userId);
  res.json(chars.map(c => ({
    ...c,
    level: c.level ?? 1,
    xp: c.xp ?? 0,
    gold: c.gold ?? 100,
    inventory: JSON.parse(c.inventory_json || '[]')
  })));
});

router.post('/', authMiddleware, (req, res) => {
  const { name, race, class: charClass } = req.body;
  if (!name || !race || !charClass) {
    return res.status(400).json({ error: 'Nome, raça e classe são obrigatórios' });
  }
  const raceKey = race.toLowerCase();
  const classKey = charClass.toLowerCase();
  if (!RACE_BONUSES[raceKey] || !CLASS_BASES[classKey]) {
    return res.status(400).json({ error: 'Raça ou classe inválida' });
  }

  const base = CLASS_BASES[classKey];
  const bonus = RACE_BONUSES[raceKey];
  const maxHp = Math.max(1, base.hp + bonus.hp);
  const maxMana = Math.max(0, base.mana + bonus.mana);
  const spriteKey = `player-${classKey}`;

  try {
    const result = db.prepare(
      `INSERT INTO characters (user_id, name, race, class, sprite_key, hp, max_hp, mana, max_mana)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(req.user.userId, name, raceKey, classKey, spriteKey, maxHp, maxHp, maxMana, maxMana);

    const char = db.prepare('SELECT id, name, race, class, sprite_key, hp, max_hp, mana, max_mana, inventory_json, map_id, x, y, level, xp, gold FROM characters WHERE id = ?').get(result.lastInsertRowid);
    if (!char) {
      return res.status(500).json({ error: 'Falha ao criar personagem' });
    }
    res.json({
      ...char,
      level: char.level ?? 1,
      xp: char.xp ?? 0,
      gold: char.gold ?? 100,
      inventory: JSON.parse(char.inventory_json || '[]')
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ error: 'Já existe um personagem com este nome' });
    }
    throw err;
  }
});

export { router, authMiddleware };
