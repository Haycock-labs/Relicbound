import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CREATURES } from '../js/data/creatures.js';
import { damageDealt, MAX_DAMAGE, MAX_HEALTH, MIN_DAMAGE } from '../js/systems/battle-rules.js';
import { percentile, simulate } from '../tools/battle-sim.mjs';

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

const battles = simulate({ pairs: 150 });

test('battles are neither over in a moment nor endless', () => {
  const { turns } = battles;
  // Turns count both sides, so 10 is five each.
  assert.ok(percentile(turns, 0.1) >= 8 && percentile(turns, 0.9) <= 22 && turns.at(-1) <= 60, `${turns[0]} to ${turns.at(-1)}`);
});

test('going first is not decisive', () => {
  assert.ok(battles.firstWins > 0.42 && battles.firstWins < 0.62, `${battles.firstWins}`);
});

test('every creature is worth a place in a deck, and none is a must', () => {
  for (const { id, name } of CREATURES) {
    const rate = battles.winRate.get(id);
    assert.ok(rate >= 0.33 && rate <= 0.67, `${name} is in the winning deck ${Math.round(rate * 100)}% of the time`);
  }
});

test('each level of opponent is harder than the one before', () => {
  for (const skills of [['steady', 'novice'], ['sharp', 'steady']]) {
    const { wins } = simulate({ pairs: 80, skills });
    assert.ok(wins > 0.52, `${skills.join(' beats ')} ${Math.round(wins * 100)}%`);
  }
});

test('the same battles always end the same way', () => {
  assert.deepEqual(simulate({ pairs: 5 }), simulate({ pairs: 5 }));
});
