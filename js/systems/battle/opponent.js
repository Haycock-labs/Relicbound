/**
 * How computer opponents choose. Ordinary programmed rules: try every tile and every move on a copy of
 * the battle, score what is left standing, and take the best. No chance is involved.
 */
import { getCreature } from '../../data/creatures.js';
import { act, activeUnit, hitFor, moveBlocked, moveOf, onField, reserves, stepsFor, targetTiles, walkableTiles } from './engine.js';
import { isAttack, MAX_HEALTH } from '../battle-rules.js';
import { distance } from './grid.js';

/**
 * finish     how much it values making a creature fall, on top of the damage
 * caution    how much it minds standing where it can be hit
 * support    how much it values healing, shields and hindering effects
 * special    whether it uses special moves
 * swaps      whether it pulls hurt creatures out
 * foresight  how many turns ahead it plays out its best few ideas
 */
export const SKILLS = Object.freeze({
  novice: { name: 'Novice', finish: 0, caution: 0, support: 0.3, special: false, swaps: false, foresight: 0 },
  steady: { name: 'Steady', finish: 3, caution: 0.1, support: 0.7, special: true, swaps: false, foresight: 0 },
  keen: { name: 'Keen', finish: 3, caution: 0.1, support: 0.7, special: true, swaps: true, foresight: 2 },
  sharp: { name: 'Sharp', finish: 3, caution: 0.1, support: 0.7, special: true, swaps: true, foresight: 6 },
});

/** How many of its ideas a player with foresight thinks through. */
const IDEAS = 6;
const SWAP_BELOW = 3;
const HEALTHY = 7;

function teamValue(battle, side, skill) {
  return battle.units.filter((unit) => unit.side === side).reduce((sum, unit) => {
    if (unit.place === 'fallen') return sum - skill.finish;
    const hindered = Object.values(unit.statuses).reduce((total, turns) => total + turns, 0);
    return sum + unit.health + skill.support * (unit.shield * 0.7 - hindered * 0.8) + unit.energy * 0.25;
  }, 0);
}

/** The most this creature could be hit for before it acts again, counted from every foe in reach. */
function danger(battle, unit) {
  return onField(battle, 1 - unit.side).reduce((sum, foe) => {
    const reach = foe.statuses.rooted ? 0 : stepsFor(getCreature(foe.creatureId));
    const hits = ['basic', 'active'].filter((slot) => slot === 'basic' || !moveBlocked({ ...foe, energy: foe.energy + 1 }, slot))
      .map((slot) => moveOf(foe, slot))
      .filter((ability) => isAttack(ability) && distance(foe.tile, unit.tile) <= ability.range + reach)
      .map((ability) => hitFor(foe, unit, ability));
    return sum + Math.max(0, ...hits);
  }, 0);
}

/** A small pull towards the nearest foe, so nobody hangs back out of reach. */
function tooFar(battle, unit) {
  const nearest = Math.min(...onField(battle, 1 - unit.side).map((foe) => distance(foe.tile, unit.tile)));
  return Math.max(0, nearest - moveOf(unit, 'basic').range);
}

function score(battle, unitId, side, skill) {
  if (battle.over) return battle.winner === side ? 1000 : -1000;
  const unit = battle.units.find(({ id }) => id === unitId);
  const standing = unit.place === 'field' ? skill.caution * danger(battle, unit) + 0.35 * tooFar(battle, unit) : 0;
  return teamValue(battle, side, skill) - teamValue(battle, 1 - side, skill) - standing;
}

/** Every sensible turn, best first. Equal scores keep the order they were found in, so nothing is left to chance. */
function rankTurns(battle, skill) {
  const { id, side, health } = activeUnit(battle);
  const ideas = [];
  const consider = (from, before, action, bonus = 0) => {
    const after = act(from, action).battle;
    ideas.push({ value: score(after, id, side, skill) + bonus, actions: [...before, action], after });
  };
  const slots = skill.special ? ['basic', 'active'] : ['basic'];
  for (const tile of [null, ...walkableTiles(battle).keys()]) {
    const before = tile === null ? [] : [{ type: 'move', tile }];
    const from = tile === null ? battle : act(battle, before[0]).battle;
    for (const slot of slots) for (const target of targetTiles(from, slot)) consider(from, before, { type: 'use', slot, tile: target });
    consider(from, before, { type: 'guard' });
  }
  if (skill.swaps && health <= SWAP_BELOW) {
    const [fresh] = reserves(battle, side).filter((unit) => unit.health >= HEALTHY);
    if (fresh) consider(battle, [], { type: 'swap', unitId: fresh.id }, (MAX_HEALTH - health) * 0.3);
  }
  return ideas.sort((a, b) => b.value - a.value);
}

/** Plays on from an idea, with both sides choosing steadily, and scores where it leads. */
function lookAhead({ after }, side, turns) {
  let battle = after;
  for (let turn = 0; turn < turns && !battle.over; turn += 1) {
    for (const action of rankTurns(battle, SKILLS.steady)[0].actions) battle = act(battle, action).battle;
  }
  if (battle.over) return battle.winner === side ? 1000 : -1000;
  return teamValue(battle, side, SKILLS.steady) - teamValue(battle, 1 - side, SKILLS.steady);
}

/** Returns the actions for one whole turn: perhaps a move, then what ends the turn. */
export function chooseTurn(battle, skillId = 'steady') {
  const skill = SKILLS[skillId];
  const ideas = rankTurns(battle, skill);
  if (!skill.foresight) return ideas[0].actions;
  const { side } = activeUnit(battle);
  return ideas.slice(0, IDEAS)
    .map((idea) => ({ ...idea, value: lookAhead(idea, side, skill.foresight) }))
    .sort((a, b) => b.value - a.value)[0].actions;
}
