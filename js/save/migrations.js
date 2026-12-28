/**
 * Save migrations. MIGRATIONS[n] takes a version n document and returns version n + 1.
 *
 * To change the save shape: raise SAVE_VERSION in schema.js, add the step here, and add
 * a test with a real example of the old document. Never edit a step that has shipped.
 */
import { isPlainObject } from '../utils/validation.js';

const REPLACED = Object.freeze({ brackenstride: 'withypede', kilnmarten: 'strikehare', noctavane: 'shuttersloth' });

export const MIGRATIONS = Object.freeze({
  /** Version 2 adds favourites. A damaged collection is left for validation to repair. */
  1: (save) => (isPlainObject(save.collection)
    ? { ...save, collection: { ...save.collection, favourites: [] } }
    : save),
  /** Version 3 adds battles. */
  2: (save) => ({
    ...save,
    battles: { team: [], fought: 0, won: 0, beaten: {} },
    settings: isPlainObject(save.settings) ? { ...save.settings, battleSpeed: 'normal' } : save.settings,
  }),
  /** Version 4 swaps the grid battles' team of five for a deck. Opponents already beaten stay beaten. */
  3: (save) => {
    if (!isPlainObject(save.battles)) return save;
    const { team, ...battles } = save.battles;
    return { ...save, battles: { ...battles, deck: [] } };
  },
  /** Version 5 puts new creatures in the places of three evolved forms. Whoever found the old one has found the new one. */
  4: (save) => {
    const swap = (id) => (Object.hasOwn(REPLACED, id) ? REPLACED[id] : id);
    const swapAll = (list) => (Array.isArray(list) ? list.map(swap) : list);
    const { collection, battles } = save;
    return {
      ...save,
      collection: isPlainObject(collection) ? {
        ...collection,
        discovered: isPlainObject(collection.discovered) ? Object.fromEntries(Object.entries(collection.discovered).map(([id, seenAt]) => [swap(id), seenAt])) : collection.discovered,
        favourites: swapAll(collection.favourites),
        owned: Array.isArray(collection.owned) ? collection.owned.map((entry) => (isPlainObject(entry) ? { ...entry, creatureId: swap(entry.creatureId) } : entry)) : collection.owned,
      } : collection,
      battles: isPlainObject(battles) ? { ...battles, deck: swapAll(battles.deck) } : battles,
    };
  },
  /** Version 6 counts battles for every card, borrowed or not. The level kept with each bonded creature could never rise, so it goes. */
  5: (save) => {
    const { collection } = save;
    if (!isPlainObject(collection)) return save;
    const owned = Array.isArray(collection.owned)
      ? collection.owned.map((entry) => { if (!isPlainObject(entry)) return entry; const { level, ...rest } = entry; return rest; })
      : collection.owned;
    return { ...save, collection: { ...collection, owned, cards: {} } };
  },
});

export function migrate(input, targetVersion, steps = MIGRATIONS) {
  let save = structuredClone(input);
  while (save.version < targetVersion) {
    const step = steps[save.version];
    if (!step) throw new Error(`no migration from version ${save.version}`);
    save = { ...step(save), version: save.version + 1 };
  }
  return save;
}
