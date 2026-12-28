/**
 * The battle engine: turns, movement, moves, swaps and winning. docs/BATTLE_SYSTEM.md has the rules.
 *
 * It never touches the page, the clock or chance. A battle is a plain object, and the same actions
 * always give the same result, so it can be tested, replayed and later checked by a server.
 *
 * act(battle, action) returns { battle, events }. The battle passed in is never changed. Actions:
 *   { type: 'move', tile }             once a turn, before anything else
 *   { type: 'use', slot, tile }        slot is basic or active, tile is where it is aimed
 *   { type: 'guard' }                  the next hits do less
 *   { type: 'swap', unitId }           a reserve takes this creature's place
 *   { type: 'wait' }                   end the turn
 * Everything except a move ends the turn.
 */
import { getAbility } from '../../data/abilities.js';
import { getCreature } from '../../data/creatures.js';
import { attackPower, damageDealt, ENERGY_PER_TURN, isAttack, MAX_HEALTH, MIN_DAMAGE } from '../battle-rules.js';
import { columnOf, distance, GRID_SIZE, isTile, neighbours, reachable, rowOf, toTile, TILE_COUNT } from './grid.js';

export const PLAYER = 0;
export const OPPONENT = 1;
export const FIELD_SIZE = 3;
export const RESERVE_SIZE = 2;
export const TEAM_SIZE = FIELD_SIZE + RESERVE_SIZE;
export const GUARD_REDUCTION = 2;
/** After this many rounds the side with more health left wins, so no battle can go on for ever. */
export const ROUND_LIMIT = 30;
const FAST_SPEED = 7;
/** Where the first three stand, by column. */
const START_COLUMNS = [1, 2, 3];

const homeRow = (side) => (side === PLAYER ? GRID_SIZE - 1 : 0);
const attributesOf = (unit) => getCreature(unit.creatureId).attributes;
const has = (unit, status) => unit.statuses[status] > 0;

/** Steps a creature may take in a turn: two, or three if it is fast or has to get close to attack. */
export const stepsFor = (creature) =>
  (creature.attributes.speed >= FAST_SPEED || getAbility(creature.abilities[0]).range === 1 ? 3 : 2);
export const moveOf = (unit, slot) => getAbility(getCreature(unit.creatureId).abilities[slot === 'basic' ? 0 : 1]);
export const getUnit = (battle, id) => battle.units.find((unit) => unit.id === id) ?? null;
export const activeUnit = (battle) => getUnit(battle, battle.activeId);
export const onField = (battle, side = null) =>
  battle.units.filter((unit) => unit.place === 'field' && (side === null || unit.side === side));
export const reserves = (battle, side) => battle.units.filter((unit) => unit.place === 'reserve' && unit.side === side);
export const unitAt = (battle, tile) => battle.units.find((unit) => unit.place === 'field' && unit.tile === tile) ?? null;

const copyUnit = (unit) => ({ ...unit, statuses: { ...unit.statuses } });
const copyBattle = (battle) => ({ ...battle, units: battle.units.map(copyUnit), queue: [...battle.queue] });
const blockedTiles = (battle) => new Set([...battle.obstacles, ...onField(battle).map(({ tile }) => tile)]);

/* Setting up and passing turns. These change the battle they are given, which is always a copy. */

/** @param {{ teams: string[][], obstacles?: number[] }} options  creature ids for the player, then the opponent */
export function createBattle({ teams, obstacles = [] }) {
  for (const team of teams) {
    if (team.length < 1 || team.length > TEAM_SIZE || !team.every(getCreature)) throw new Error('A team needs one to five known creatures');
  }
  const units = teams.flatMap((team, side) => team.map((creatureId, index) => ({
    id: `${side}-${index}`, side, creatureId,
    place: index < FIELD_SIZE ? 'field' : 'reserve',
    tile: index < FIELD_SIZE ? toTile(homeRow(side), START_COLUMNS[index]) : null,
    health: MAX_HEALTH, shield: 0, energy: 0, guarding: false, statuses: {},
  })));
  const starts = new Set(units.map(({ tile }) => tile));
  if (!obstacles.every((tile) => isTile(tile) && !starts.has(tile))) throw new Error('An obstacle is out of place');
  const battle = { units, obstacles: [...obstacles], round: 0, queue: [], activeId: null, moved: false, winner: null, over: false };
  const events = [];
  nextTurn(battle, events);
  return { battle, events };
}

/** `after` is how the creature looks once the event has happened, so a screen can draw each step in turn. */
const report = (events, type, unit, details = {}) => events.push({ type, unitId: unit.id, after: copyUnit(unit), ...details });

function turnOrder(battle) {
  // Equal speeds take it in turns to go first, by round.
  const leader = battle.round % 2 ? PLAYER : OPPONENT;
  const speed = (unit) => (has(unit, 'slowed') ? 0 : attributesOf(unit).speed);
  return onField(battle).sort((a, b) => speed(b) - speed(a) || (a.side === leader ? 0 : 1) - (b.side === leader ? 0 : 1)).map(({ id }) => id);
}

function finish(battle, events, winner) {
  Object.assign(battle, { winner, over: true, queue: [], activeId: null });
  events.push({ type: 'over', winner });
}

function checkWinner(battle, events) {
  if (battle.over) return true;
  const standing = [PLAYER, OPPONENT].filter((side) => battle.units.some((unit) => unit.side === side && unit.place !== 'fallen'));
  if (standing.length === 1) finish(battle, events, standing[0]);
  return battle.over;
}

function finishOnHealth(battle, events) {
  const total = (side) => battle.units.reduce((sum, unit) => sum + (unit.side === side ? unit.health : 0), 0);
  const lead = total(PLAYER) - total(OPPONENT);
  finish(battle, events, lead === 0 ? null : lead > 0 ? PLAYER : OPPONENT);
}

function nextTurn(battle, events) {
  while (!battle.over) {
    if (!battle.queue.length) {
      if (battle.round >= ROUND_LIMIT) { finishOnHealth(battle, events); return; }
      battle.round += 1;
      battle.queue = turnOrder(battle);
      events.push({ type: 'round', round: battle.round });
    }
    const unit = getUnit(battle, battle.queue.shift());
    if (unit.place !== 'field') continue;
    Object.assign(battle, { activeId: unit.id, moved: false });
    unit.guarding = false;
    if (has(unit, 'burning')) {
      hurt(battle, events, unit, 1, 'burn');
      if (checkWinner(battle, events)) return;
      if (unit.place !== 'field') continue;
    }
    unit.energy = Math.min(attributesOf(unit).energy, unit.energy + ENERGY_PER_TURN);
    report(events, 'turn', unit);
    return;
  }
}

function endTurn(battle, events, unit) {
  for (const id of Object.keys(unit.statuses)) if ((unit.statuses[id] -= 1) <= 0) delete unit.statuses[id];
  report(events, 'ended', unit);
  if (!checkWinner(battle, events)) nextTurn(battle, events);
}

/** A reserve steps in as near as it can to the middle of its own side. It acts from the next round. */
function sendReserve(battle, events, side) {
  const [reserve] = reserves(battle, side);
  if (!reserve) return;
  const blocked = blockedTiles(battle);
  const away = (tile) => Math.abs(rowOf(tile) - homeRow(side)) * GRID_SIZE + Math.abs(columnOf(tile) - 2);
  const [tile] = Array.from({ length: TILE_COUNT }, (_, i) => i).filter((i) => !blocked.has(i)).sort((a, b) => away(a) - away(b));
  Object.assign(reserve, { place: 'field', tile });
  report(events, 'enter', reserve);
}

function hurt(battle, events, unit, amount, cause) {
  const blocked = cause === 'burn' ? 0 : Math.min(unit.shield, amount);
  unit.shield -= blocked;
  unit.health = Math.max(0, unit.health - (amount - blocked));
  report(events, 'hurt', unit, { amount: amount - blocked, blocked, cause });
  if (unit.health > 0) return;
  Object.assign(unit, { place: 'fallen', tile: null, shield: 0, statuses: {}, guarding: false });
  report(events, 'fall', unit);
  sendReserve(battle, events, unit.side);
}

/* What the acting creature may do. */

/** @returns {Map<number, number>} tiles it can walk to, with the steps each one takes */
export function walkableTiles(battle) {
  const unit = activeUnit(battle);
  if (!unit || battle.moved || has(unit, 'rooted')) return new Map();
  return reachable(unit.tile, stepsFor(getCreature(unit.creatureId)), blockedTiles(battle));
}

/** Why a move cannot be used at all right now, or null. */
export function moveBlocked(unit, slot) {
  if (slot === 'basic') return null;
  if (has(unit, 'silenced')) return 'silenced';
  return unit.energy < moveOf(unit, slot).energy ? 'energy' : null;
}

const areaTiles = (tile) => new Set([tile, ...neighbours(tile)]);
const powerOf = (ability, type) => ability.effects.find((effect) => effect.type === type)?.power ?? 0;
/** Healing someone who is well, or shielding someone already shielded as much, would do nothing. */
const wouldHelp = (unit, ability) => (powerOf(ability, 'heal') > 0 && unit.health < MAX_HEALTH) || powerOf(ability, 'shield') > unit.shield;

/** Everyone a move reaches when aimed at `tile`. */
export function unitsHit(battle, unit, ability, tile) {
  const foes = onField(battle, 1 - unit.side);
  const friends = onField(battle, unit.side);
  switch (ability.target) {
    case 'enemy': return foes.filter((foe) => foe.tile === tile);
    case 'area': { const area = areaTiles(tile); return foes.filter((foe) => area.has(foe.tile)); }
    case 'enemies': return foes;
    case 'allies': return friends;
    default: return friends.filter((friend) => friend.tile === tile);
  }
}

/** Tiles a move can be aimed at. Moves that reach a whole side are aimed at the creature using them. */
export function targetTiles(battle, slot) {
  const unit = activeUnit(battle);
  if (!unit || moveBlocked(unit, slot)) return [];
  const ability = moveOf(unit, slot);
  const useful = (tile) => {
    const hit = unitsHit(battle, unit, ability, tile);
    return isAttack(ability) ? hit.length > 0 : hit.some((friend) => wouldHelp(friend, ability));
  };
  if (['self', 'allies', 'enemies'].includes(ability.target)) return useful(unit.tile) ? [unit.tile] : [];
  return Array.from({ length: TILE_COUNT }, (_, tile) => tile).filter((tile) => distance(unit.tile, tile) <= ability.range && useful(tile));
}

/* Carrying out moves. */

/** Runs towards the target through free tiles and stops at the nearest one it can reach. */
function stepTowards(battle, events, unit, tile, steps) {
  if (has(unit, 'rooted')) return;
  const options = [...reachable(unit.tile, steps, blockedTiles(battle))];
  const [best] = options.sort((a, b) => distance(a[0], tile) - distance(b[0], tile) || a[1] - b[1] || a[0] - b[0]);
  if (!best || distance(best[0], tile) >= distance(unit.tile, tile)) return;
  [unit.tile] = best;
  report(events, 'move', unit);
}

/** Pushes straight away from the attacker, until an edge, an obstacle or another creature stops it. */
function pushAway(battle, events, from, unit, tiles) {
  const rows = rowOf(unit.tile) - rowOf(from);
  const columns = columnOf(unit.tile) - columnOf(from);
  const [rowStep, columnStep] = Math.abs(rows) >= Math.abs(columns) ? [Math.sign(rows), 0] : [0, Math.sign(columns)];
  const blocked = blockedTiles(battle);
  const start = unit.tile;
  for (let i = 0; i < tiles; i += 1) {
    const row = rowOf(unit.tile) + rowStep;
    const column = columnOf(unit.tile) + columnStep;
    if (row < 0 || row >= GRID_SIZE || column < 0 || column >= GRID_SIZE || blocked.has(toTile(row, column))) break;
    unit.tile = toTile(row, column);
  }
  if (unit.tile !== start) report(events, 'move', unit, { pushed: true });
}

/** Damage one creature's attack does to another, before any shield. */
export function hitFor(user, target, ability) {
  const dealt = damageDealt({
    power: attackPower(ability), attack: attributesOf(user).attack, defence: attributesOf(target).defence, dazzled: has(user, 'dazzled'),
  });
  return target.guarding ? Math.max(MIN_DAMAGE, dealt - GUARD_REDUCTION) : dealt;
}

function useMove(battle, events, unit, slot, tile) {
  const ability = moveOf(unit, slot);
  const targets = unitsHit(battle, unit, ability, tile);
  const attacking = isAttack(ability);
  unit.energy -= ability.energy;
  report(events, 'use', unit, { abilityId: ability.id, targetIds: targets.map(({ id }) => id), tile });
  const standing = (target) => target.place === 'field';
  for (const effect of ability.effects) {
    if (effect.type === 'step') { stepTowards(battle, events, unit, tile, effect.tiles); continue; }
    // An attack that also heals gives the health to the attacker.
    for (const target of attacking && effect.type === 'heal' ? [unit] : targets.filter(standing)) {
      if (effect.type === 'damage') hurt(battle, events, target, hitFor(unit, target, ability), 'attack');
      else if (effect.type === 'heal') {
        const amount = Math.min(effect.power, MAX_HEALTH - target.health);
        target.health += amount;
        if (amount) report(events, 'heal', target, { amount });
      } else if (effect.type === 'shield') {
        if (effect.power <= target.shield) continue;
        target.shield = effect.power;
        report(events, 'shield', target, { amount: effect.power });
      } else if (effect.type === 'status') {
        target.statuses[effect.status] = Math.max(target.statuses[effect.status] ?? 0, effect.turns);
        report(events, 'status', target, { status: effect.status });
      } else if (effect.type === 'push') pushAway(battle, events, unit.tile, target, effect.tiles);
    }
  }
}

export function act(current, action) {
  if (current.over) throw new Error('The battle is over');
  const battle = copyBattle(current);
  const events = [];
  const unit = activeUnit(battle);
  switch (action.type) {
    case 'move':
      if (!walkableTiles(battle).has(action.tile)) throw new Error('It cannot move there');
      unit.tile = action.tile;
      battle.moved = true;
      report(events, 'move', unit);
      return { battle, events };
    case 'use':
      if (!['basic', 'active'].includes(action.slot) || !targetTiles(battle, action.slot).includes(action.tile)) throw new Error('It cannot do that');
      useMove(battle, events, unit, action.slot, action.tile);
      break;
    case 'guard':
      unit.guarding = true;
      report(events, 'guard', unit);
      break;
    case 'swap': {
      const reserve = reserves(battle, unit.side).find(({ id }) => id === action.unitId);
      if (!reserve) throw new Error('That creature is not in reserve');
      Object.assign(reserve, { place: 'field', tile: unit.tile });
      Object.assign(unit, { place: 'reserve', tile: null });
      report(events, 'leave', unit);
      report(events, 'enter', reserve);
      break;
    }
    case 'wait': break;
    default: throw new Error(`Unknown action: ${action.type}`);
  }
  endTurn(battle, events, unit);
  return { battle, events };
}

/**
 * What a move would do to each creature it reaches, worked out by carrying it out on a copy.
 * @returns {{ unitId: string, damage: number, heal: number, shield: number, falls: boolean }[]}
 */
export function forecast(current, slot, tile) {
  const battle = copyBattle(current);
  const events = [];
  useMove(battle, events, activeUnit(battle), slot, tile);
  const results = new Map();
  for (const { type, unitId, amount, blocked = 0 } of events) {
    if (!['hurt', 'heal', 'shield', 'fall'].includes(type)) continue;
    const result = results.get(unitId) ?? { unitId, damage: 0, heal: 0, shield: 0, falls: false };
    if (type === 'hurt') result.damage += amount + blocked;
    else if (type === 'fall') result.falls = true;
    else result[type] += amount;
    results.set(unitId, result);
  }
  return [...results.values()];
}
