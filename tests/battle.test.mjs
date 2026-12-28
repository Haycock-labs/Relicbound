import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CREATURES, getCreature } from '../js/data/creatures.js';
import { getDistrict } from '../js/data/districts.js';
import { OPPONENTS } from '../js/data/opponents.js';
import { createSave, inspectSave, SAVE_VERSION } from '../js/save/schema.js';
import { isDiscovered } from '../js/systems/collection.js';
import {
  act, activeUnit, createBattle, forecast, getUnit, onField, OPPONENT, PLAYER, reserves, ROUND_LIMIT, stepsFor, targetTiles, walkableTiles,
} from '../js/systems/battle/engine.js';
import { distance, neighbours, reachable, toTile } from '../js/systems/battle/grid.js';
import { chooseTurn, SKILLS } from '../js/systems/battle/opponent.js';
import { availableCreatures, currentTeam, isOpen, isOnLoan, recordBattle } from '../js/systems/battle/roster.js';
import { NOW, saveWithStarter } from './helpers.mjs';

const start = (mine, theirs, obstacles) => createBattle({ teams: [mine, theirs], obstacles }).battle;
/** Puts a battle into an exact position: `changes` maps a unit id to new values, and `active` acts now. */
function arrange(battle, active, changes = {}) {
  const copy = structuredClone(battle);
  for (const [id, values] of Object.entries(changes)) Object.assign(getUnit(copy, id), values);
  return Object.assign(copy, { activeId: active, queue: [], moved: false });
}
const play = (battle, skills) => {
  while (!battle.over) for (const action of chooseTurn(battle, skills[activeUnit(battle).side])) battle = act(battle, action).battle;
  return battle;
};

test('distance counts steps, and walking goes round whatever is in the way', () => {
  assert.equal(distance(toTile(0, 0), toTile(4, 4)), 8);
  assert.deepEqual(neighbours(0), [1, 5]);
  assert.deepEqual([...reachable(0, 1, new Set([1])).keys()], [5]);
  assert.equal(reachable(0, 3, new Set([1])).get(6), 2);
  assert.equal(reachable(0, 9, new Set([1, 5])).size, 0);
});

test('three start on the field, two wait, and the fastest acts first', () => {
  const battle = start(['mosskip', 'cindrel', 'noxling', 'cobblet', 'potkin'], ['tenebrick']);
  assert.equal(onField(battle, PLAYER).length, 3);
  assert.equal(reserves(battle, PLAYER).length, 2);
  assert.equal(activeUnit(battle).creatureId, 'cindrel');
  assert.equal(activeUnit(battle).energy, 1);
  assert.throws(() => start([], ['mosskip']));
  assert.throws(() => start(['mosskip'], ['nobody']));
  assert.throws(() => start(['mosskip'], ['cindrel'], [toTile(4, 1)]));
});

test('a creature moves once, before it acts, and never through anything', () => {
  const battle = start(['cindrel'], ['tenebrick'], [toTile(3, 1)]);
  assert.equal(stepsFor(getCreature('cindrel')), 3);
  assert.ok(!walkableTiles(battle).has(toTile(3, 1)));
  const moved = act(battle, { type: 'move', tile: toTile(4, 2) }).battle;
  assert.equal(activeUnit(moved).tile, toTile(4, 2));
  assert.equal(walkableTiles(moved).size, 0);
  assert.equal(activeUnit(battle).tile, toTile(4, 1), 'the battle passed in is unchanged');
  assert.throws(() => act(moved, { type: 'move', tile: toTile(4, 3) }));
  assert.throws(() => act(battle, { type: 'move', tile: toTile(0, 1) }));
});

test('an attack needs its target in reach, does the damage the rule says, and ends the turn', () => {
  const far = start(['cindrel'], ['mosskip']);
  assert.deepEqual(targetTiles(far, 'basic'), []);
  const near = arrange(far, '0-0', { '1-0': { tile: toTile(3, 1) } });
  assert.deepEqual(targetTiles(near, 'basic'), [toTile(3, 1)]);
  assert.deepEqual(forecast(near, 'basic', toTile(3, 1)), [{ unitId: '1-0', damage: 2, heal: 0, shield: 0, falls: false }]);
  const after = act(near, { type: 'use', slot: 'basic', tile: toTile(3, 1) }).battle;
  assert.equal(getUnit(after, '1-0').health, 8);
  assert.throws(() => act(far, { type: 'use', slot: 'basic', tile: toTile(0, 1) }));
});

test('a special move costs energy, and a silenced creature cannot use one', () => {
  const near = arrange(start(['cindrel'], ['mosskip']), '0-0', { '1-0': { tile: toTile(2, 1) } });
  assert.deepEqual(targetTiles(near, 'active'), []);
  const ready = arrange(near, '0-0', { '0-0': { energy: 2 } });
  assert.deepEqual(targetTiles(ready, 'active'), [toTile(2, 1)]);
  const after = act(ready, { type: 'use', slot: 'active', tile: toTile(2, 1) }).battle;
  assert.equal(getUnit(after, '1-0').health, 6);
  assert.equal(getUnit(after, '0-0').tile, toTile(3, 1), 'Ember Dash runs up to its target');
  assert.deepEqual(targetTiles(arrange(ready, '0-0', { '0-0': { energy: 2, statuses: { silenced: 1 } } }), 'active'), []);
});

test('an area hits the tiles beside it, and only foes', () => {
  const battle = arrange(start(['noxling', 'cobblet'], ['mosskip', 'cindrel', 'potkin']), '0-0', {
    '0-0': { tile: toTile(3, 2), energy: 2 }, '0-1': { tile: toTile(2, 1) },
    '1-0': { tile: toTile(1, 1) }, '1-1': { tile: toTile(2, 2) }, '1-2': { tile: toTile(0, 4) },
  });
  const after = act(battle, { type: 'use', slot: 'active', tile: toTile(1, 2) }).battle;
  assert.ok(getUnit(after, '1-0').health < 10 && getUnit(after, '1-1').health < 10);
  assert.equal(getUnit(after, '1-2').health, 10);
  assert.equal(getUnit(after, '0-1').health, 10);
  assert.equal(getUnit(after, '1-0').statuses.dazzled, 1);
});

test('shields soak up damage, healing stops at full health, and neither is wasted', () => {
  const near = arrange(start(['cindrel'], ['mosskip']), '0-0', { '1-0': { tile: toTile(3, 1), shield: 1 } });
  const target = getUnit(act(near, { type: 'use', slot: 'basic', tile: toTile(3, 1) }).battle, '1-0');
  assert.deepEqual([target.health, target.shield], [9, 0]);
  const healer = arrange(start(['mosskip'], ['tenebrick']), '0-0', { '0-0': { energy: 3 } });
  assert.deepEqual(targetTiles(healer, 'active'), []);
  const hurt = arrange(healer, '0-0', { '0-0': { energy: 3, health: 9 } });
  assert.equal(getUnit(act(hurt, { type: 'use', slot: 'active', tile: toTile(4, 1) }).battle, '0-0').health, 10);
});

test('guarding softens hits until the creature acts again', () => {
  const battle = arrange(start(['tenebrick'], ['drainmaw']), '0-0', { '1-0': { tile: toTile(3, 1), energy: 3 } });
  const guarded = act(battle, { type: 'guard' }).battle;
  const swallow = (from) => act(arrange(from, '1-0', { '1-0': { energy: 3 } }), { type: 'use', slot: 'active', tile: toTile(4, 1) });
  const lost = (from) => swallow(from).events.find(({ type }) => type === 'hurt').amount;
  assert.equal(lost(battle) - lost(guarded), 2);
  assert.equal(getUnit(act(swallow(guarded).battle, { type: 'wait' }).battle, '0-0').guarding, false);
});

test('a push goes straight back and stops at an edge, an obstacle or another creature', () => {
  const pushed = (obstacles, row) => {
    const battle = arrange(start(['cobblet'], ['mosskip'], obstacles), '0-0', { '0-0': { tile: toTile(row + 1, 2), energy: 2 }, '1-0': { tile: toTile(row, 2) } });
    return getUnit(act(battle, { type: 'use', slot: 'active', tile: toTile(row, 2) }).battle, '1-0').tile;
  };
  assert.equal(pushed([], 2), toTile(0, 2));
  assert.equal(pushed([], 1), toTile(0, 2));
  assert.equal(pushed([toTile(1, 2)], 2), toTile(2, 2));
});

test('statuses do what they say and wear off', () => {
  const rooted = arrange(start(['cindrel'], ['tenebrick']), '0-0', { '0-0': { statuses: { rooted: 1 } } });
  assert.equal(walkableTiles(rooted).size, 0);
  const next = act(rooted, { type: 'wait' }).battle;
  assert.ok(walkableTiles(arrange(next, '0-0')).size > 0);
  const slowed = arrange(start(['cindrel'], ['tenebrick']), '1-0', { '0-0': { statuses: { slowed: 2 } } });
  assert.equal(activeUnit(act(slowed, { type: 'wait' }).battle).id, '1-0');
  const burning = arrange(start(['cindrel', 'cobblet'], ['tenebrick']), '1-0', { '0-0': { statuses: { burning: 1 } } });
  assert.equal(getUnit(act(burning, { type: 'wait' }).battle, '0-0').health, 9);
});

test('a reserve steps in when a creature falls, and losing everyone loses the battle', () => {
  const battle = arrange(start(['cindrel'], ['mosskip', 'cobblet', 'potkin', 'noxling']), '0-0', { '1-0': { tile: toTile(3, 1), health: 1 } });
  const { battle: after, events } = act(battle, { type: 'use', slot: 'basic', tile: toTile(3, 1) });
  assert.equal(getUnit(after, '1-0').place, 'fallen');
  assert.equal(getUnit(after, '1-3').place, 'field');
  assert.ok(events.some(({ type, unitId }) => type === 'enter' && unitId === '1-3'));
  const last = arrange(start(['cindrel'], ['mosskip']), '0-0', { '1-0': { tile: toTile(3, 1), health: 1 } });
  const won = act(last, { type: 'use', slot: 'basic', tile: toTile(3, 1) }).battle;
  assert.deepEqual([won.over, won.winner], [true, PLAYER]);
  assert.throws(() => act(won, { type: 'wait' }));
});

test('burning can finish a creature, and the battle with it', () => {
  const battle = arrange(start(['cindrel'], ['tenebrick']), '0-0', { '1-0': { health: 1, statuses: { burning: 1 } } });
  assert.equal(act({ ...battle, queue: ['1-0'] }, { type: 'wait' }).battle.winner, PLAYER);
});

test('swapping keeps the hurt creature’s health and puts a reserve in its place', () => {
  const battle = arrange(start(['cindrel', 'mosskip', 'noxling', 'cobblet'], ['tenebrick']), '0-0', { '0-0': { health: 3 } });
  const after = act(battle, { type: 'swap', unitId: '0-3' }).battle;
  assert.deepEqual([getUnit(after, '0-3').tile, getUnit(after, '0-0').place, getUnit(after, '0-0').health], [toTile(4, 1), 'reserve', 3]);
  assert.throws(() => act(battle, { type: 'swap', unitId: '1-0' }));
});

test('a battle nobody finishes is decided on health', () => {
  let battle = arrange(start(['mosskip'], ['cobblet']), '0-0', { '1-0': { health: 9 } });
  while (!battle.over) battle = act(battle, { type: 'wait' }).battle;
  assert.deepEqual([battle.round, battle.winner], [ROUND_LIMIT, PLAYER]);
});

/** Teams that between them use every creature, so every move is carried out somewhere. */
const TEAM_PAIRS = Array.from({ length: 30 }, (_, i) => {
  const pick = (offset) => CREATURES[(i + offset * 7) % CREATURES.length].id;
  return [[0, 1, 2, 3, 4].map(pick), [5, 6, 7, 8, 9].map(pick)].map((team) => [...new Set(team)]);
});

test('computer opponents always choose legal turns, and battles last a sensible time', () => {
  const rounds = TEAM_PAIRS.map((teams) => play(start(...teams, [toTile(2, 0), toTile(2, 4)]), ['steady', 'steady']).round).sort((a, b) => a - b);
  assert.ok(rounds[3] >= 5 && rounds[26] <= 14, rounds.join(' '));
});

test('the same battle always plays out the same way', () => {
  const battle = () => play(start(...TEAM_PAIRS[3]), ['keen', 'steady']);
  assert.deepEqual(battle(), battle());
});

test('each level of opponent is harder than the one before', () => {
  const levels = Object.keys(SKILLS);
  levels.slice(1).forEach((better, index) => {
    // Both sides of each pairing, so neither the teams nor going first decide it.
    const wins = TEAM_PAIRS.slice(0, 10).flatMap((teams) => [PLAYER, OPPONENT].map((side) => {
      const skills = side === PLAYER ? [better, levels[index]] : [levels[index], better];
      return play(start(...teams), skills).winner === side;
    })).filter(Boolean).length;
    assert.ok(wins >= 13, `${better} won ${wins} of 20 against ${levels[index]}`);
  });
});

test('every opponent is complete, and leaves the rarest creatures as a surprise', () => {
  for (const { team, district, skill, obstacles, greeting, beaten } of OPPONENTS) {
    assert.ok(getDistrict(district) && SKILLS[skill] && greeting && beaten);
    assert.equal(new Set(team).size, team.length);
    for (const id of team) assert.ok(!['legendary', 'mythic'].includes(getCreature(id).rarity), id);
    assert.ok(start(['mosskip', 'cindrel', 'noxling'], team, obstacles));
  }
});

test('a new player can field all three starters, with the other two on loan', () => {
  const save = saveWithStarter('noxling');
  assert.deepEqual(currentTeam(save), ['noxling', 'mosskip', 'cindrel']);
  assert.deepEqual(availableCreatures(save).map(({ id }) => isOnLoan(save, id)), [false, true, true]);
});

test('meeting creatures counts win or lose, but only a win opens the next opponent', () => {
  const save = saveWithStarter();
  const [first, second] = OPPONENTS;
  assert.ok(isOpen(save, first.id) && !isOpen(save, second.id) && !isOpen(save, 'nobody'));
  assert.deepEqual(recordBattle(save, first.id, OPPONENT, NOW), first.team);
  assert.ok(first.team.every((id) => isDiscovered(save, id)) && !isOpen(save, second.id));
  assert.deepEqual(recordBattle(save, first.id, PLAYER, NOW), []);
  assert.ok(isOpen(save, second.id));
  assert.deepEqual([save.battles.fought, save.battles.won], [2, 1]);
  const { status, save: reread } = inspectSave(save, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(reread, save);
});

test('a real version 2 save keeps everything and gains battles', async () => {
  const old = JSON.parse(await readFile(new URL('./fixtures/save-v2.json', import.meta.url), 'utf8'));
  assert.equal(old.version, 2);
  const { status, save } = inspectSave(old, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(save, { ...old, version: SAVE_VERSION, battles: createSave(NOW).battles, settings: { ...old.settings, battleSpeed: 'normal' } });
});

test('damaged battle records are repaired', () => {
  const save = { ...saveWithStarter(), battles: { team: ['cindrel', 'nobody', 'cindrel'], fought: 2, won: 9, beaten: { nobody: 'x', 'wren-abara': 'x' } } };
  const { status, save: fixed } = inspectSave(save, NOW);
  assert.equal(status, 'repaired');
  assert.deepEqual([fixed.battles.team, fixed.battles.won, Object.keys(fixed.battles.beaten)], [['cindrel'], 2, ['wren-abara']]);
});
