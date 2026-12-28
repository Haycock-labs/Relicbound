import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CREATURES } from '../js/data/creatures.js';
import { createSave } from '../js/save/schema.js';
import { addOwned, chooseStarter, collectionSummary, DEFAULT_FILTER, discover, filterCollection, getCompanion, isDiscovered, isOwned } from '../js/systems/collection.js';
import { NOW, saveWithStarter } from './helpers.mjs';

const ids = (save, filter) => filterCollection(save, { ...DEFAULT_FILTER, ...filter }).map(({ creature }) => creature.id);

test('choosing a starter bonds with one creature and discovers all three', () => {
  const save = saveWithStarter('noxling');
  assert.equal(save.starter.creatureId, 'noxling');
  assert.equal(getCompanion(save).creature.name, 'Noxling');
  assert.deepEqual(['mosskip', 'cindrel', 'noxling'].map((id) => isDiscovered(save, id)), [true, true, true]);
  assert.deepEqual(['mosskip', 'cindrel', 'noxling'].map((id) => isOwned(save, id)), [false, false, true]);
});

test('a starter can only be chosen once, and only from the three', () => {
  const save = saveWithStarter();
  const before = structuredClone(save);
  assert.throws(() => chooseStarter(save, 'cindrel'), /already/);
  assert.deepEqual(save, before);
  for (const id of ['meridrake', 'missing', undefined, '__proto__']) assert.throws(() => chooseStarter(createSave(), id), /Not a starter/);
});

test('owning a creature discovers it, and duplicates are separate creatures', () => {
  const save = saveWithStarter();
  const first = addOwned(save, 'puddlemote', 'test', NOW);
  const second = addOwned(save, 'puddlemote', 'test', NOW);
  assert.notEqual(first.id, second.id);
  assert.ok(isDiscovered(save, 'puddlemote'));
  assert.equal(getCompanion(save).creature.id, 'mosskip', 'the companion does not change');
  assert.deepEqual(collectionSummary(save), { total: CREATURES.length, discovered: 4, owned: 2 });
  assert.throws(() => addOwned(save, 'missing', 'test'), /Unknown creature/);
});

test('discovering again keeps the first date', () => {
  const save = saveWithStarter();
  discover(save, 'mosskip', new Date('2030-01-01'));
  assert.equal(save.collection.discovered.mosskip, NOW.toISOString());
});

test('filters by element and status, alone and together', () => {
  const save = saveWithStarter();
  assert.equal(ids(save).length, CREATURES.length);
  assert.deepEqual(ids(save, { element: 'ember' }), ['cindrel', 'strikehare', 'clinkerjaw', 'smoulderpip']);
  assert.deepEqual(ids(save, { status: 'discovered' }), ['mosskip', 'cindrel', 'noxling']);
  assert.deepEqual(ids(save, { status: 'bonded' }), ['mosskip']);
  assert.deepEqual(ids(save, { element: 'ember', status: 'undiscovered' }), ['strikehare', 'clinkerjaw', 'smoulderpip']);
});

test('search ignores case, spaces and accents, and finds numbers', () => {
  const save = saveWithStarter();
  assert.deepEqual(ids(save, { query: '  MOSS ' }), ['mosskip']);
  assert.deepEqual(ids(save, { query: 'nóx' }), ['noxling']);
  assert.deepEqual(ids(save, { query: '#003' }), ['cindrel']);
  assert.deepEqual(ids(save, { query: '(.*' }), []);
});

test('search never reveals a creature the player has not discovered', () => {
  const save = saveWithStarter();
  assert.deepEqual(ids(save, { query: 'tenebrick' }), []);
  assert.deepEqual(ids(save, { query: '17' }), ['tenebrick'], 'its number is already on the card');
});

test('preview mode reveals entries without changing progress', () => {
  const save = saveWithStarter();
  save.settings.codexPreview = 'on';
  assert.deepEqual(ids(save, { query: 'tenebrick' }), ['tenebrick']);
  assert.equal(collectionSummary(save).discovered, 3);
});
