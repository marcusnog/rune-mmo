/**
 * Validação de pacotes recebidos - rejeita malformados
 * @module network/PacketValidator
 */
import { MAX_CHAT_MESSAGE_LENGTH } from '../config/constants.js';

const schemas = {
  'player:join': (d) => d && (typeof d.name === 'string' || d.characterId != null || d.token != null),
  'player:move': (d) => d && typeof d.x === 'number' && typeof d.y === 'number' && d.x >= 0 && d.y >= 0,
  'player:attack': (d) => d && typeof d.targetId === 'string',
  'chat:message': (d) => d && typeof d.message === 'string' && d.message.length <= MAX_CHAT_MESSAGE_LENGTH,
  'item:use': (d) => d && typeof d.slotIndex === 'number' && d.slotIndex >= 0,
  'item:pickup': (d) => d && (typeof d.itemId === 'string' || typeof d.itemId === 'number'),
  'skill:use': (d) => d && typeof d.slotIndex === 'number' && d.slotIndex >= 0 && d.slotIndex <= 18,
  'npc:interact': (d) => d && typeof d.npcId === 'string',
  'quest:accept': (d) => d && typeof d.questId === 'string'
};

export function validate(event, data) {
  const fn = schemas[event];
  if (!fn) return true;
  return fn(data) === true;
}
