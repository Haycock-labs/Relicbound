import assert from 'node:assert/strict';
import { test } from 'node:test';
import { migrate, MIGRATIONS } from '../js/save/migrations.js';
import { createSave, inspectSave, MAX_BOND, SAVE_VERSION } from '../js/save/schema.js';
import { cleanText, toInteger } from '../js/utils/validation.js';
import { NOW, saveWithStarter } from './helpers.mjs';

const inspect = (change) => {
  const save = saveWithStarter();
  change(save);
  return inspectSave(save, NOW);
};

test('new and started saves pass unchanged', () => {
  for (const save of [createSave(NOW), saveWithStarter()]) assert.deepEqual(inspectSave(save, NOW), { status: 'ok', save, issues: [] });
});

test('bad values are repaired one by one and good ones are kept', () => {
  const { status, save, issues } = inspect((draft) => {
    draft.profile.name = 'Luke';
    draft.settings = { motion: 'reduced', textSize: 'enormous' };
    draft.progression.xp = -5;
    draft.collection.cards = { mosskip: { points: -4, look: 'solid-gold' }, cindrel: { points: 3, look: 'silver' }, nobody: {} };
    draft.collection.owned[0].bond = Number.NaN;
    draft.extra = 'dropped';
  });
  assert.equal(status, 'repaired');
  assert.equal(save.profile.name, 'Luke');
  assert.deepEqual(save.settings, { motion: 'reduced', textSize: 'standard', ambience: 'on', codexPreview: 'off', battleSpeed: 'normal' });
  assert.equal(save.progression.xp, 0);
  assert.deepEqual(save.collection.cards, { mosskip: { points: 0, look: 'classic' }, cindrel: { points: 3, look: 'silver' } });
  assert.equal(save.collection.owned[0].bond, 0);
  assert.equal(Object.hasOwn(save, 'extra'), false);
  assert.ok(issues.includes('settings.textSize'));
});

test('unknown creatures and duplicate ids are removed', () => {
  const { save } = inspect((draft) => {
    const [starter] = draft.collection.owned;
    draft.collection.owned.push({ ...starter }, { ...starter, id: 'other', creatureId: 'not-real' }, null, 'x');
    draft.collection.discovered['not-real'] = NOW.toISOString();
  });
  assert.equal(save.collection.owned.length, 1);
  assert.equal(Object.hasOwn(save.collection.discovered, 'not-real'), false);
});

test('missing links between sections are rebuilt', () => {
  const noOwned = inspect((draft) => { draft.collection.owned = []; draft.collection.companionId = null; }).save;
  assert.equal(noOwned.collection.owned[0].creatureId, 'mosskip');
  assert.equal(noOwned.collection.companionId, noOwned.collection.owned[0].id);

  const noStarter = inspect((draft) => { draft.starter = null; }).save;
  assert.equal(noStarter.starter.creatureId, 'mosskip');

  const notDiscovered = inspect((draft) => { draft.collection.discovered = {}; }).save;
  assert.ok(notDiscovered.collection.discovered.mosskip);
});

test('a creature that is not a starter cannot be stored as one', () => {
  const { save } = inspect((draft) => { draft.starter.creatureId = 'meridrake'; });
  assert.equal(save.starter.creatureId, 'mosskip');
});

test('any section can be missing or the wrong type without an error', () => {
  for (const key of ['profile', 'starter', 'collection', 'progression', 'settings', 'revision', 'createdAt']) {
    for (const value of [undefined, null, 0, 'text', [], [[]], true]) {
      const result = inspect((draft) => { draft[key] = value; });
      assert.ok(result.save, `${key}: ${JSON.stringify(value)}`);
      assert.equal(inspectSave(result.save, NOW).status, 'ok', 'a repaired save is a valid save');
    }
  }
});

test('hostile keys do not reach object prototypes', () => {
  const { save } = inspectSave(JSON.parse(`{"app":"relicbound","version":1,"profile":{"__proto__":{"polluted":1}},
    "collection":{"discovered":{"__proto__":{"polluted":1},"constructor":"x"},"owned":[]}}`), NOW);
  assert.ok(save);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(Object.keys(save.collection.discovered), []);
});

test('bond never goes above its limit', () => {
  assert.equal(inspect((draft) => { draft.collection.owned[0].bond = 1e9; }).save.collection.owned[0].bond, MAX_BOND);
});

test('names are trimmed, limited and cleaned', () => {
  assert.equal(cleanText('  Luke \n H  ', 20), 'Luke H');
  assert.equal(cleanText('🦊'.repeat(30), 20), '🦊'.repeat(20));
  assert.equal(cleanText('a\u202Eb', 20), 'a b');
  assert.equal(cleanText(null, 20), '');
});

test('numbers must be real numbers', () => {
  assert.equal(toInteger('5', { fallback: 1 }), 1);
  assert.equal(toInteger(Infinity, { fallback: 1 }), 1);
  assert.equal(toInteger(5.9), 5);
});

test('migrations run in order, do not change the original and stop at a gap', () => {
  const steps = { 1: (save) => ({ ...save, a: 1 }), 2: (save) => ({ ...save, b: save.a + 1 }) };
  const original = { version: 1 };
  assert.deepEqual(migrate(original, 3, steps), { version: 3, a: 1, b: 2 });
  assert.deepEqual(original, { version: 1 });
  assert.throws(() => migrate({ version: 1 }, 4, steps), /version 3/);
});

test('every released save version has a migration', () => {
  for (let version = 1; version < SAVE_VERSION; version += 1) assert.equal(typeof MIGRATIONS[version], 'function');
});
