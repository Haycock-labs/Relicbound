/** What a player may put in a deck, which opponents are open, and what a finished battle leaves in the save. */
import { CHARMS } from '../../data/charms.js';
import { CREATURES } from '../../data/creatures.js';
import { OPPONENTS } from '../../data/opponents.js';
import { discover, getCompanion, isDiscovered, isOwned } from '../collection.js';
import { rewardPlayed } from '../card-levels.js';
import { PLAYER } from './engine.js';

/** A deck is this many different creatures, with this many copies of each, and one of every charm. */
export const DECK_CREATURES = 8;
export const COPIES = 2;

/** Every Common can be borrowed from the start, and so can anything the player has met. */
export const canUse = (save, creature) => creature.rarity === 'common' || isDiscovered(save, creature.id);
export const isOnLoan = (save, creatureId) => !isOwned(save, creatureId);
/** Bonded creatures first, then those already met, then the rest of the Commons. */
export function availableCreatures(save) {
  const order = ({ id }) => (isOwned(save, id) ? 0 : isDiscovered(save, id) ? 1 : 2);
  return CREATURES.filter((creature) => canUse(save, creature)).sort((a, b) => order(a) - order(b));
}

/** The deck used last time. A first deck is the companion and whoever else is available. */
export function currentDeck(save) {
  const available = availableCreatures(save).map(({ id }) => id);
  const saved = save.battles.deck.filter((id) => available.includes(id));
  const start = saved.length ? saved : [getCompanion(save).creature.id];
  return [...new Set([...start, ...available])].slice(0, DECK_CREATURES);
}

/** Turns a list of creature ids into the cards the engine shuffles. */
export const buildDeck = (creatureIds) => [
  ...creatureIds.flatMap((id) => Array.from({ length: COPIES }, () => ({ kind: 'creature', id }))),
  ...CHARMS.map(({ id }) => ({ kind: 'charm', id })),
];

export const isBeaten = (save, opponentId) => Object.hasOwn(save.battles.beaten, opponentId);
export function isOpen(save, opponentId) {
  const index = OPPONENTS.findIndex(({ id }) => id === opponentId);
  return index === 0 || (index > 0 && isBeaten(save, OPPONENTS[index - 1].id));
}

/**
 * Creatures `seen` on the table, on either side, count as met, win or lose. The ones the player `played` earn
 * points towards their card's level. Returns who is newly met and who went up a level.
 */
export function recordBattle(save, opponentId, { winner, seen, played }, now = new Date()) {
  const met = [...new Set(seen)].filter((id) => !isDiscovered(save, id));
  for (const id of met) discover(save, id, now);
  save.battles.fought += 1;
  if (winner === PLAYER) {
    save.battles.won += 1;
    save.battles.beaten[opponentId] ??= now.toISOString();
  }
  return { met, raised: rewardPlayed(save, played, winner === PLAYER) };
}
