/**
 * Society rank and creature bond. The numbers are working values: see docs/PROGRESSION_SYSTEM.md.
 */
import { MAX_BOND } from '../save/schema.js';
import { dayKey } from '../utils/formatting.js';

export const EVENING_XP = 20;
export const EVENING_BOND = 5;
const XP_STEP = 40;

/** Total experience needed to reach a Society rank: 0, 40, 120, 240, 400... */
export const xpForRank = (rank) => (XP_STEP * rank * (rank - 1)) / 2;

export function societyRank(xp) {
  let rank = 1;
  while (xpForRank(rank + 1) <= xp) rank += 1;
  const start = xpForRank(rank);
  return { rank, current: xp - start, needed: xpForRank(rank + 1) - start };
}

const BOND_RANKS = [
  { at: 0, name: 'New bond' },
  { at: 20, name: 'Familiar' },
  { at: 45, name: 'Trusted' },
  { at: 75, name: 'Devoted' },
  { at: 100, name: 'Relicbound' },
];
export const bondRank = (bond) => BOND_RANKS.findLast((rank) => bond >= rank.at).name;

export const canShareEvening = (save, now = new Date()) =>
  save.collection.companionId !== null && save.progression.lastEvening !== dayKey(now);

/** Once per calendar day the player can spend an evening with their companion. */
export function shareEvening(save, now = new Date()) {
  if (!canShareEvening(save, now)) return false;
  const companion = save.collection.owned.find((entry) => entry.id === save.collection.companionId);
  companion.bond = Math.min(MAX_BOND, companion.bond + EVENING_BOND);
  save.progression.xp += EVENING_XP;
  save.progression.eveningsShared += 1;
  save.progression.lastEvening = dayKey(now);
  return true;
}
