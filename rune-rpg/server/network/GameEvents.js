/**
 * Constantes de eventos - evita string mágicas
 * API Socket.io mantida compatível com cliente
 * @module network/GameEvents
 */

export const GameEvents = {
  PLAYER_JOIN: 'player:join',
  PLAYER_LEAVE: 'player:leave',
  PLAYER_JOINED: 'player:joined',
  PLAYER_ERROR: 'player:error',
  PLAYER_MOVE: 'player:move',
  PLAYER_MOVED: 'player:moved',
  PLAYER_SPAWN: 'player:spawn',
  PLAYER_DESPAWN: 'player:despawn',
  PLAYER_STATS: 'player:stats',
  PLAYERS_LIST: 'players:list',
  PLAYER_ATTACK: 'player:attack',
  ITEM_USE: 'item:use',
  ITEM_PICKUP: 'item:pickup',
  ITEM_SPAWNED: 'item:spawned',
  ITEM_REMOVED: 'item:removed',
  CHAT_MESSAGE: 'chat:message',
  COMBAT_ATTACK: 'combat:attack',
  MOBS_LIST: 'mobs:list',
  MOB_DEATH: 'mob:death'
};
