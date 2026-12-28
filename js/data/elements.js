/** Shared vocabulary from sections 3.3 to 3.7 of MASTER_SPECIFICATION.md. */

export const ELEMENTS = Object.freeze({
  verdant: { id: 'verdant', name: 'Verdant' },
  ember: { id: 'ember', name: 'Ember' },
  tidal: { id: 'tidal', name: 'Tidal' },
  volt: { id: 'volt', name: 'Volt' },
  umbral: { id: 'umbral', name: 'Umbral' },
  lumen: { id: 'lumen', name: 'Lumen' },
  neutral: { id: 'neutral', name: 'Neutral' },
});

/**
 * `rank` is how many stops are lit on a rarity line. Rarity is about prestige only:
 * it must never decide strength, and tests/data.test.mjs checks that it does not.
 */
export const RARITIES = Object.freeze({
  common: { id: 'common', name: 'Common', rank: 1 },
  uncommon: { id: 'uncommon', name: 'Uncommon', rank: 2 },
  rare: { id: 'rare', name: 'Rare', rank: 3 },
  epic: { id: 'epic', name: 'Epic', rank: 4 },
  legendary: { id: 'legendary', name: 'Legendary', rank: 5 },
  mythic: { id: 'mythic', name: 'Mythic', rank: 6 },
});
export const MAX_RARITY_RANK = Object.keys(RARITIES).length;

/** Visual design categories, not gameplay classes. The full roster aims for ten of each. */
export const CATEGORIES = Object.freeze({
  cute: { id: 'cute', name: 'Cute' },
  strange: { id: 'strange', name: 'Strange' },
  terrifying: { id: 'terrifying', name: 'Terrifying' },
});

export const ROLES = Object.freeze({
  defender: 'Defender', support: 'Support', striker: 'Striker', swift: 'Swift', disruptor: 'Disruptor', tactician: 'Tactician',
});

/** Base attributes at level 1. `attack` is shown as Strength, because "attack" on a card is the damage of its free attack. `max` is the top of the scale when drawn as a line. Health sets a creature's size, and its energy cost follows. */
export const ATTRIBUTES = Object.freeze([
  { id: 'health', name: 'Health', max: 15 },
  { id: 'attack', name: 'Strength', max: 10 },
  { id: 'defence', name: 'Defence', max: 10 },
  { id: 'speed', name: 'Speed', max: 10 },
  { id: 'accuracy', name: 'Accuracy', max: 10 },
  { id: 'resistance', name: 'Resistance', max: 10 },
  { id: 'energy', name: 'Energy', max: 6 },
]);

/**
 * Every creature shares one attribute total (health and energy aside), so a Common is worth
 * training as much as a Mythic. `npm run balance` checks what the numbers do in battle.
 */
export const ATTRIBUTE_BUDGET = 30;
