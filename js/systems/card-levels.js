/** Card levels and the looks they unlock. Levels never touch attack, health, cost or moves. See docs/PROGRESSION_SYSTEM.md. */
import { LOOKS } from '../data/looks.js';

/** Points needed in total for levels 1, 2, 3... A card earns one for a battle it was played in, and another if that battle was won. */
export const LEVEL_POINTS = Object.freeze([0, 2, 6, 12, 20]);
export const MAX_CARD_LEVEL = LEVEL_POINTS.length;

const levelFor = (points) => LEVEL_POINTS.findLastIndex((needed) => points >= needed) + 1;
const pointsOf = (save, creatureId) => save.collection.cards[creatureId]?.points ?? 0;

export const cardLevel = (save, creatureId) => levelFor(pointsOf(save, creatureId));

/** How far a card is into its level. `needed` is null at the top level. */
export function levelProgress(save, creatureId) {
  const points = pointsOf(save, creatureId);
  const level = levelFor(points);
  const start = LEVEL_POINTS[level - 1];
  return { level, current: points - start, needed: level === MAX_CARD_LEVEL ? null : LEVEL_POINTS[level] - start };
}

export function isUnlocked(save, creatureId, look) {
  if (look.level) return cardLevel(save, creatureId) >= look.level;
  return save.collection.owned.some((entry) => entry.creatureId === creatureId && entry.bond >= look.bond);
}

/** The look a card is drawn with. A chosen look that is not unlocked counts as the first one. */
export function cardLook(save, creatureId) {
  const chosen = LOOKS.find(({ id }) => id === save.collection.cards[creatureId]?.look);
  return chosen && isUnlocked(save, creatureId, chosen) ? chosen.id : LOOKS[0].id;
}

/** Returns false, which cancels the save, for a look that is not unlocked. */
export function chooseLook(save, creatureId, lookId) {
  const look = LOOKS.find(({ id }) => id === lookId);
  if (!look || !isUnlocked(save, creatureId, look)) return false;
  save.collection.cards[creatureId] = { points: pointsOf(save, creatureId), look: lookId };
  return true;
}

/** Gives every creature the player put on the table its points. Returns those that went up a level. */
export function rewardPlayed(save, creatureIds, won) {
  const raised = [];
  for (const id of new Set(creatureIds)) {
    const before = cardLevel(save, id);
    save.collection.cards[id] = { look: LOOKS[0].id, ...save.collection.cards[id], points: pointsOf(save, id) + (won ? 2 : 1) };
    const level = cardLevel(save, id);
    if (level > before) raised.push({ id, level, looks: LOOKS.filter((look) => look.level > before && look.level <= level).map(({ name }) => name) });
  }
  return raised;
}
