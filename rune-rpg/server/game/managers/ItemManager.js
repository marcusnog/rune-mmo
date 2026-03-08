/**
 * Drops, pickup, despawn de itens
 * @module game/managers/ItemManager
 */
import { nextItem } from '../../utils/IdGenerator.js';

const TEMPLATES = {
  gold: { name: 'Gold', type: 'material', stackable: true },
  potion: { name: 'Health Potion', type: 'consumable', effect: 'heal', value: 20, stackable: true },
  health_pot: { name: 'Health Potion', type: 'consumable', effect: 'heal', value: 20, stackable: true },
  manaPotion: { name: 'Mana Potion', type: 'consumable', effect: 'mana', value: 15, stackable: true },
  slime_gel: { name: 'Slime Gel', type: 'material', stackable: true },
  rusty_dagger: { name: 'Rusty Dagger', type: 'weapon', stackable: false },
  goblin_sword: { name: 'Goblin Sword', type: 'weapon', stackable: false }
};

export class ItemManager {
  constructor() {
    this.items = new Map();
  }

  spawn(mapId, x, y, templateId, count = 1) {
    const template = TEMPLATES[templateId] || TEMPLATES.gold;
    const id = nextItem();
    const item = {
      id,
      mapId,
      x,
      y,
      templateId,
      name: template.name,
      type: template.type,
      stackable: template.stackable,
      count
    };
    if (template.effect) item.effect = template.effect;
    if (template.value !== undefined) item.value = template.value;
    this.items.set(id, item);
    return item;
  }

  get(id) {
    return this.items.get(id);
  }

  remove(id) {
    const item = this.items.get(id);
    this.items.delete(id);
    return item;
  }
}
