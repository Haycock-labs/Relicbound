/** Who a player may field, which opponents are open, and what a finished battle leaves in the save. */
import { CREATURES } from '../../data/creatures.js';
import { getOpponent, OPPONENTS } from '../../data/opponents.js';
import { discover, getCompanion, isDiscovered, isOwned } from '../collection.js';
import { PLAYER, TEAM_SIZE } from './engine.js';

/**
 * Any creature the player has met can fight. Those they have not bonded with are on loan from the Society,
 * so a new player, who has met the three starters, can field a full front line. Bonded creatures come first.
 */
export const availableCreatures = (save) => CREATURES.filter(({ id }) => isDiscovered(save, id))
  .sort((a, b) => Number(isOwned(save, b.id)) - Number(isOwned(save, a.id)));
export const isOnLoan = (save, creatureId) => !isOwned(save, creatureId);

/** The team used last time, or the companion and whoever else is available. Always at least one creature. */
export function currentTeam(save) {
  const available = availableCreatures(save).map(({ id }) => id);
  const team = save.battles.team.filter((id) => available.includes(id)).slice(0, TEAM_SIZE);
  if (team.length) return team;
  const companion = getCompanion(save).creature.id;
  return [companion, ...available.filter((id) => id !== companion)].slice(0, TEAM_SIZE);
}

export const isBeaten = (save, opponentId) => Object.hasOwn(save.battles.beaten, opponentId);
export function isOpen(save, opponentId) {
  const index = OPPONENTS.findIndex(({ id }) => id === opponentId);
  return index === 0 || (index > 0 && isBeaten(save, OPPONENTS[index - 1].id));
}

/** Fighting a creature counts as meeting it, win or lose. Returns the ids that are new to the player. */
export function recordBattle(save, opponentId, winner, now = new Date()) {
  const met = getOpponent(opponentId).team.filter((id) => !isDiscovered(save, id));
  for (const id of met) discover(save, id, now);
  save.battles.fought += 1;
  if (winner === PLAYER) {
    save.battles.won += 1;
    save.battles.beaten[opponentId] ??= now.toISOString();
  }
  return met;
}
