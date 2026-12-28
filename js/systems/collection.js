/** Rules for discovering, owning and browsing creatures. Pure functions over the save document. */
import { CREATURES, getCreature, isCreatureId, isStarterId, STARTERS } from '../data/creatures.js';
import { createOwnedCreature } from '../save/schema.js';

export const isDiscovered = (save, creatureId) => Object.hasOwn(save.collection.discovered, creatureId);
export const isOwned = (save, creatureId) => save.collection.owned.some((entry) => entry.creatureId === creatureId);
export const getOwned = (save, creatureId) => save.collection.owned.filter((entry) => entry.creatureId === creatureId);

/** The creature currently walking with the player, joined with its catalogue record. */
export function getCompanion(save) {
  const owned = save.collection.owned.find((entry) => entry.id === save.collection.companionId);
  return owned ? { owned, creature: getCreature(owned.creatureId) } : null;
}

export function discover(save, creatureId, now = new Date()) {
  if (!isCreatureId(creatureId)) throw new Error(`Unknown creature: ${creatureId}`);
  save.collection.discovered[creatureId] ??= now.toISOString();
}

export function addOwned(save, creatureId, origin, now = new Date()) {
  discover(save, creatureId, now);
  const entry = createOwnedCreature(creatureId, origin, now);
  save.collection.owned.push(entry);
  save.collection.companionId ??= entry.id;
  return entry;
}

/** A player bonds with exactly one starter. Meeting all three adds them all to the Codex. */
export function chooseStarter(save, creatureId, now = new Date()) {
  if (!isStarterId(creatureId)) throw new Error(`Not a starter: ${creatureId}`);
  if (save.starter) throw new Error('A starter has already been chosen');
  for (const starter of STARTERS) discover(save, starter.id, now);
  const entry = addOwned(save, creatureId, 'starter', now);
  save.starter = { creatureId, chosenAt: now.toISOString() };
  save.collection.companionId = entry.id;
  return entry;
}

/** Preview mode shows every Codex entry without changing what the player has really discovered. */
export const isPreviewing = (save) => save.settings.codexPreview === 'on';
export const isRevealed = (save, creatureId) => isPreviewing(save) || isDiscovered(save, creatureId);

export const DEFAULT_FILTER = Object.freeze({ element: 'all', status: 'all', query: '' });

const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Collection entries that match a filter. An undiscovered creature is found by its number only,
 * so searching never gives away a name.
 */
export function filterCollection(save, { element, status, query } = DEFAULT_FILTER) {
  const term = fold(query ?? '').trim().replace(/^#/, '');
  return CREATURES
    .map((creature) => ({
      creature,
      discovered: isRevealed(save, creature.id),
      level: Math.max(0, ...getOwned(save, creature.id).map((entry) => entry.level)) || null,
    }))
    .filter(({ creature, discovered, level }) => {
      if (element && element !== 'all' && creature.element !== element) return false;
      if (status === 'discovered' && !discovered) return false;
      if (status === 'undiscovered' && discovered) return false;
      if (status === 'bonded' && !level) return false;
      if (!term) return true;
      if (/^\d+$/.test(term)) return creature.number === Number(term);
      return discovered && fold([creature.name, creature.epithet, creature.element, creature.rarity].join(' ')).includes(term);
    });
}

export function collectionSummary(save) {
  return {
    total: CREATURES.length,
    discovered: CREATURES.filter((creature) => isDiscovered(save, creature.id)).length,
    owned: CREATURES.filter((creature) => isOwned(save, creature.id)).length,
  };
}
