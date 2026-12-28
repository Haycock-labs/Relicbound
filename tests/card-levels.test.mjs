import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOOKS } from '../js/data/looks.js';
import { cardLevel, cardLook, chooseLook, LEVEL_POINTS, levelProgress, MAX_CARD_LEVEL, rewardPlayed } from '../js/systems/card-levels.js';
import { saveWithStarter } from './helpers.mjs';

test('cards level up by being played, borrowed or not, and faster by winning', () => {
  const save = saveWithStarter();
  assert.deepEqual(rewardPlayed(save, ['mosskip', 'mosskip', 'cobblet'], false), []);
  assert.deepEqual(levelProgress(save, 'mosskip'), { level: 1, current: 1, needed: 2 });
  assert.deepEqual(rewardPlayed(save, ['mosskip'], true), [{ id: 'mosskip', level: 2, looks: ['Silver'] }]);
  assert.deepEqual([cardLevel(save, 'mosskip'), cardLevel(save, 'cobblet'), cardLevel(save, 'potkin')], [2, 1, 1]);
  for (let battle = 0; battle < 20; battle += 1) rewardPlayed(save, ['mosskip'], true);
  assert.deepEqual([levelProgress(save, 'mosskip').level, levelProgress(save, 'mosskip').needed], [MAX_CARD_LEVEL, null]);
});

test('every level has a look, and a look can only be chosen once it is unlocked', () => {
  assert.deepEqual(LOOKS.filter(({ level }) => level).map(({ level }) => level), LEVEL_POINTS.map((_, index) => index + 1));
  const save = saveWithStarter();
  assert.equal(chooseLook(save, 'mosskip', 'silver'), false);
  assert.equal(chooseLook(save, 'mosskip', 'nothing'), false);
  assert.equal(cardLook(save, 'mosskip'), 'classic');
  rewardPlayed(save, ['mosskip'], true);
  assert.equal(chooseLook(save, 'mosskip', 'silver'), true);
  rewardPlayed(save, ['mosskip'], false);
  assert.equal(cardLook(save, 'mosskip'), 'silver', 'playing on keeps the choice');
  save.collection.cards.mosskip.look = 'midnight';
  assert.equal(cardLook(save, 'mosskip'), 'classic', 'an edited save cannot show a locked look');
});

test('the keepsake look needs a trusted bond', () => {
  const save = saveWithStarter();
  assert.equal(chooseLook(save, 'mosskip', 'keepsake'), false);
  save.collection.owned[0].bond = 45;
  assert.equal(chooseLook(save, 'mosskip', 'keepsake'), true);
  assert.equal(chooseLook(save, 'cobblet', 'keepsake'), false, 'a borrowed card has no bond');
});
