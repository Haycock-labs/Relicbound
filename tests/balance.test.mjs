import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CREATURES, getCreature } from '../js/data/creatures.js';
import { damageDealt, MAX_DAMAGE, MAX_HEALTH, MIN_DAMAGE } from '../js/systems/battle-rules.js';
import { percentile, simulateBattle, simulateDuels, simulateTeams } from '../tools/battle-sim.mjs';

test('damage is power, moved by one for each full three points between attack and defence', () => {
  const cases = [[5, 5, 3], [7, 5, 3], [8, 5, 4], [9, 3, 5], [5, 7, 3], [5, 8, 2]];
  for (const [attack, defence, expected] of cases) assert.equal(damageDealt({ power: 3, attack, defence }), expected, `${attack} against ${defence}`);
  assert.equal(damageDealt({ power: 3, attack: 5, defence: 5, dazzled: true }), 2);
});

test('every hit does something, and none can take all of a creature’s health', () => {
  assert.equal(damageDealt({ power: 1, attack: 1, defence: 10, dazzled: true }), MIN_DAMAGE);
  assert.equal(damageDealt({ power: 5, attack: 10, defence: 1 }), MAX_DAMAGE);
  assert.ok(MIN_DAMAGE >= 1 && MAX_DAMAGE < MAX_HEALTH);
});

test('the same battle always ends the same way', () => {
  const battle = () => simulateBattle([[getCreature('mosskip')], [getCreature('cindrel')]]);
  assert.deepEqual(battle(), battle());
});

const duels = simulateDuels();
const teams = simulateTeams({ battles: 6000 });

test('one against one is never over in a moment, and always ends', () => {
  assert.equal(duels.unfinished, 0);
  assert.ok(duels.rounds[0] >= 3, `shortest was ${duels.rounds[0]} rounds`);
  assert.ok(percentile(duels.rounds, 0.9) <= 8);
});

test('team battles are neither short nor endless', () => {
  assert.equal(teams.unfinished, 0);
  assert.ok(percentile(teams.rounds, 0.1) >= 6 && percentile(teams.rounds, 0.9) <= 14);
});

test('every creature is worth a place in a team, and none is a must', () => {
  for (const { id, name } of CREATURES) {
    const rate = teams.winRate.get(id);
    assert.ok(rate >= 0.37 && rate <= 0.63, `${name} is in the winning team ${Math.round(rate * 100)}% of the time`);
  }
});

test('evolving makes a creature stronger', () => {
  for (const { id, evolution } of CREATURES) if (evolution?.to) assert.ok(teams.winRate.get(evolution.to.id) > teams.winRate.get(id), id);
});
