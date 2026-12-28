/** Rules for discovering, owning and browsing creatures. Pure functions over the save document. */
import { CREATURES, getCreature, isCreatureId, isStarterId, STARTERS } from '../data/creatures.js';
import { ATTRIBUTES, RARITIES } from '../data/elements.js';
import { createOwnedCreature } from '../save/schema.js';
import { cardLevel, cardLook } from './card-levels.js';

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

export const isFavourite = (save, creatureId) => save.collection.favourites.includes(creatureId);

/** Only a creature the player can see may be marked. Returns false, which cancels the save, otherwise. */
export function toggleFavourite(save, creatureId) {
  if (!isCreatureId(creatureId) || !isRevealed(save, creatureId)) return false;
  const { favourites } = save.collection;
  if (favourites.includes(creatureId)) favourites.splice(favourites.indexOf(creatureId), 1);
  else favourites.push(creatureId);
  return true;
}

export const DEFAULT_FILTER = Object.freeze({ element: 'all', status: 'all', rarity: 'all', role: 'all', query: '' });

const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Collection entries that match a filter. An undiscovered creature is found by its number only,
 * so searching never gives away a name. Rarity and role are secret too, so those filters leave it out.
 */
export function filterCollection(save, { element = 'all', status = 'all', rarity = 'all', role = 'all', query = '' } = DEFAULT_FILTER) {
  const term = fold(query).trim().replace(/^#/, '');
  return CREATURES
    .map((creature) => ({
      creature,
      discovered: isRevealed(save, creature.id),
      favourite: isRevealed(save, creature.id) && isFavourite(save, creature.id),
      bonded: isOwned(save, creature.id),
      level: cardLevel(save, creature.id),
      look: cardLook(save, creature.id),
    }))
    .filter(({ creature, discovered, favourite, bonded }) => {
      if (element !== 'all' && creature.element !== element) return false;
      if (status === 'discovered' && !discovered) return false;
      if (status === 'undiscovered' && discovered) return false;
      if (status === 'bonded' && !bonded) return false;
      if (status === 'favourites' && !favourite) return false;
      if (rarity !== 'all' && !(discovered && creature.rarity === rarity)) return false;
      if (role !== 'all' && !(discovered && creature.roles.includes(role))) return false;
      if (!term) return true;
      if (/^\d+$/.test(term)) return creature.number === Number(term);
      return discovered && fold([creature.name, creature.epithet, creature.element, creature.rarity].join(' ')).includes(term);
    });
}

const COMPARATORS = {
  name: (a, b) => a.creature.name.localeCompare(b.creature.name, 'en'),
  level: (a, b) => b.level - a.level,
  rarity: (a, b) => RARITIES[b.creature.rarity].rank - RARITIES[a.creature.rarity].rank,
};

/**
 * Orders collection entries by `number`, `name`, `level` or `rarity`, highest first for the last two.
 * Ties go by number. Undiscovered creatures come last, in number order, so their place gives nothing away.
 */
export function sortCollection(entries, order = 'number') {
  const byNumber = (a, b) => a.creature.number - b.creature.number;
  if (order === 'number') return [...entries].sort(byNumber);
  return [...entries].sort((a, b) => b.discovered - a.discovered
    || (a.discovered && COMPARATORS[order](a, b))
    || byNumber(a, b));
}

/** Attributes of two creatures side by side. `higher` is 0 or 1 for the larger value, or null for a tie. */
export const compareAttributes = (first, second) => ATTRIBUTES.map(({ id, name, max }) => {
  const values = [first.attributes[id], second.attributes[id]];
  const higher = values[0] === values[1] ? null : Number(values[1] > values[0]);
  return { id, name, max, values, higher };
});

export function collectionSummary(save) {
  return {
    total: CREATURES.length,
    discovered: CREATURES.filter((creature) => isDiscovered(save, creature.id)).length,
    owned: CREATURES.filter((creature) => isOwned(save, creature.id)).length,
  };
}
