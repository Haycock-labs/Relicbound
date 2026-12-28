/**
 * Save migrations. MIGRATIONS[n] takes a version n document and returns version n + 1.
 *
 * To change the save shape: raise SAVE_VERSION in schema.js, add the step here, and add
 * a test with a real example of the old document. Never edit a step that has shipped.
 */
export const MIGRATIONS = Object.freeze({
  // 1: (save) => ({ ...save, newField: ... }),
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
