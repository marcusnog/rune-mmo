import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { GameWorld } from './game/World.js';
import { router as authRouter } from './routes/auth.js';
import { JWT_SECRET } from './routes/auth.js';
import { router as charactersRouter } from './routes/characters.js';
import { validate } from './network/PacketValidator.js';
import { Logger } from './utils/Logger.js';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
  pingInterval: 25000,
  pingTimeout: 60000
});

app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/characters', charactersRouter);

app.use(express.static(join(__dirname, '../client/dist')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', players: world.getPlayerCount() });
});

const world = new GameWorld(io, db);
world.initialize();

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    try {
      socket.user = jwt.verify(token, JWT_SECRET);
    } catch {}
  }
  next();
});

io.on('connection', (socket) => {
  Logger.info('player_connect', { socketId: socket.id });

  socket.on('player:join', (data) => {
    if (!validate('player:join', data)) {
      Logger.warn('invalid_packet', { event: 'player:join', socketId: socket.id });
      return;
    }
    world.playerJoin(socket, data);
    const mapId = data.mapId || world.players.get(socket.id)?.currentMap || 'start';
    socket.emit('mobs:list', world.mobs.getInMap(mapId));
  });

  socket.on('player:move', (data) => {
    if (!validate('player:move', data)) return;
    world.playerMove(socket.id, data);
  });

  socket.on('player:attack', (data) => {
    if (!validate('player:attack', data)) return;
    world.playerAttack(socket.id, data);
  });

  socket.on('skill:use', (data) => {
    if (!validate('skill:use', data)) return;
    world.playerSkillUse(socket.id, data);
  });

  socket.on('chat:message', (data) => {
    if (!validate('chat:message', data)) return;
    world.chatMessage(socket.id, data);
  });

  socket.on('item:use', (data) => {
    if (!validate('item:use', data)) return;
    world.itemUse(socket.id, data);
  });

  socket.on('item:pickup', (data) => {
    if (!validate('item:pickup', data)) return;
    world.itemPickup(socket.id, data);
  });

  socket.on('npc:interact', (data) => {
    if (!validate('npc:interact', data)) return;
    world.npcInteract(socket.id, data);
  });

  socket.on('quest:accept', (data) => {
    if (!validate('quest:accept', data)) return;
    world.questAccept(socket.id, data);
  });

  socket.on('disconnect', () => {
    world.playerLeave(socket.id);
    Logger.info('player_disconnect', { socketId: socket.id });
  });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
  Logger.info('server_start', { port: PORT });
});
