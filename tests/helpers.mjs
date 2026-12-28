import { chooseStarter } from '../js/systems/collection.js';
import { createSave } from '../js/save/schema.js';

export const NOW = new Date('2026-12-28T20:00:00Z');

export function saveWithStarter(creatureId = 'mosskip') {
  const save = createSave(NOW);
  chooseStarter(save, creatureId, NOW);
  return save;
}

/** The parts of the Web Storage API the game uses. */
export function fakeLocalStorage(entries = {}) {
  const storage = Object.create({
    getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; },
    setItem(key, value) { this[key] = String(value); },
    removeItem(key) { delete this[key]; },
  });
  return Object.assign(storage, entries);
}
