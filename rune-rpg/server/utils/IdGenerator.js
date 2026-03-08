/**
 * Geração de IDs únicos
 * @module utils/IdGenerator
 */

let nextMobId = 1000;
let nextItemId = 2000;

export function nextMob() {
  return `mob_${nextMobId++}`;
}

export function nextItem() {
  return nextItemId++;
}

export function resetIds() {
  nextMobId = 1000;
  nextItemId = 2000;
}
