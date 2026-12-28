/**
 * Save migrations. MIGRATIONS[n] takes a version n document and returns version n + 1.
 *
 * To change the save shape: raise SAVE_VERSION in schema.js, add the step here, and add
 * a test with a real example of the old document. Never edit a step that has shipped.
 */
import { isPlainObject } from '../utils/validation.js';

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
