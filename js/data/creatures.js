/**
 * The creature catalogue. Add a creature by adding a record to one of the files
 * in ./creatures/ and dropping its artwork in assets/creatures/<id>/<id>-card.webp.
 * A record with `painted: true` has finished artwork. Add `scene: true` when it also has <id>-scene.webp for the card window.
 * tests/data.test.mjs checks every record.
 */
import { STARTER_CREATURES } from './creatures/starters.js';
import { CUTE_CREATURES } from './creatures/cute.js';
import { STRANGE_CREATURES } from './creatures/strange.js';
import { TERRIFYING_CREATURES } from './creatures/terrifying.js';

/** Turns an authored record into the complete, frozen shape the game uses. */
function defineCreature({ alt, starter = false, painted = false, scene = false, ...record }) {
  return Object.freeze({
    ...record,
    starter,
    artwork: Object.freeze({
      card: `assets/creatures/${record.id}/${record.id}-card.webp`,
      scene: scene ? `assets/creatures/${record.id}/${record.id}-scene.webp` : null,
      model: null, // a GLB path once Phase 3 adds 3D models
      alt,
      status: painted ? 'final' : 'placeholder',
    }),
  });
}

export const CREATURES = Object.freeze(
  [...STARTER_CREATURES, ...CUTE_CREATURES, ...STRANGE_CREATURES, ...TERRIFYING_CREATURES]
    .map(defineCreature)
    .sort((a, b) => a.number - b.number),
);

const byId = new Map(CREATURES.map((creature) => [creature.id, creature]));

export const getCreature = (id) => byId.get(id) ?? null;
export const isCreatureId = (id) => byId.has(id);
export const STARTERS = Object.freeze(CREATURES.filter((creature) => creature.starter));
export const isStarterId = (id) => byId.get(id)?.starter === true;

/** Returns the whole evolution family, earliest form first, for any member of it. */
export function getEvolutionLine(id) {
  let first = getCreature(id);
  if (!first) return [];
  while (first.evolution?.from) first = getCreature(first.evolution.from);
  const line = [first];
  while (line.at(-1).evolution?.to) line.push(getCreature(line.at(-1).evolution.to.id));
  return line;
}
