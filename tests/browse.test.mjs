import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CREATURES, getCreature } from '../js/data/creatures.js';
import { MemoryAdapter } from '../js/save/adapters.js';
import { createSave, inspectSave, SAVE_VERSION } from '../js/save/schema.js';
import { SaveRepository } from '../js/storage.js';
import { addOwned, compareAttributes, discover, filterCollection, isFavourite, sortCollection, toggleFavourite } from '../js/systems/collection.js';
import { NOW, saveWithStarter } from './helpers.mjs';

const oldSave = JSON.parse(await readFile(new URL('./fixtures/save-v1.json', import.meta.url), 'utf8'));
const ids = (entries) => entries.map(({ creature }) => creature.id);
const filtered = (save, filter) => ids(filterCollection(save, filter));

test('rarity and role filters match discovered creatures and never give away the rest', () => {
  const save = saveWithStarter();
  const { rarity, roles: [role] } = getCreature('meridrake');
  assert.ok(!filtered(save, { rarity }).includes('meridrake'));
  assert.ok(!filtered(save, { role }).includes('meridrake'));
  discover(save, 'meridrake', NOW);
  assert.ok(filtered(save, { rarity }).includes('meridrake'));
  assert.ok(filtered(save, { role, rarity }).includes('meridrake'));
  save.settings.codexPreview = 'on';
  assert.deepEqual(filtered(save, { rarity: 'rare' }), CREATURES.filter((creature) => creature.rarity === 'rare').map(({ id }) => id));
});

test('sorting by name, level and rarity puts undiscovered creatures last, in number order', () => {
  const save = saveWithStarter('noxling');
  addOwned(save, 'meridrake', 'test', NOW);
  save.collection.cards = { meridrake: { points: 20, look: 'classic' }, noxling: { points: 2, look: 'classic' } };
  const all = filterCollection(save);
  const hidden = ids(all.filter((entry) => !entry.discovered));
  const sorted = (order) => ids(sortCollection(all, order));
  assert.deepEqual(sorted('number'), CREATURES.map(({ id }) => id));
  assert.deepEqual(sorted('name'), ['cindrel', 'meridrake', 'mosskip', 'noxling', ...hidden]);
  assert.deepEqual(sorted('level'), ['meridrake', 'noxling', 'mosskip', 'cindrel', ...hidden]);
  assert.equal(sorted('rarity')[0], 'meridrake');
  assert.deepEqual(sorted('rarity').slice(4), hidden);
  assert.deepEqual(ids(all), CREATURES.map(({ id }) => id), 'the list passed in is not changed');
});

test('favourites can be added, filtered and removed', () => {
  const save = saveWithStarter();
  assert.equal(toggleFavourite(save, 'cindrel'), true);
  assert.ok(isFavourite(save, 'cindrel'));
  assert.deepEqual(filtered(save, { status: 'favourites' }), ['cindrel']);
  assert.equal(toggleFavourite(save, 'cindrel'), true);
  assert.deepEqual(filtered(save, { status: 'favourites' }), []);
});

test('hidden and unknown creatures cannot be favourites, and one marked in preview stays hidden after it', () => {
  const save = saveWithStarter();
  for (const id of ['tenebrick', 'missing', undefined]) assert.equal(toggleFavourite(save, id), false);
  save.settings.codexPreview = 'on';
  toggleFavourite(save, 'tenebrick');
  save.settings.codexPreview = 'off';
  assert.deepEqual(filtered(save, { status: 'favourites' }), []);
});

test('a version 1 save keeps everything and gains an empty favourites list', () => {
  assert.equal(oldSave.version, 1);
  const { status, save } = inspectSave(oldSave, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(save, { ...oldSave, version: SAVE_VERSION, collection: { ...oldSave.collection, owned: oldSave.collection.owned.map(({ level, ...entry }) => entry), favourites: [], cards: {} }, battles: createSave(NOW).battles, settings: { ...oldSave.settings, battleSpeed: 'normal' } });
});

test('a version 1 save can be played on, and its favourites survive a reload', async () => {
  const adapter = new MemoryAdapter({ current: oldSave });
  const repository = new SaveRepository(adapter);
  const { outcome, save } = await repository.load();
  assert.equal(outcome, 'loaded');
  toggleFavourite(save, 'cindrel');
  await repository.save(save);
  const reloaded = await new SaveRepository(adapter).load();
  assert.equal(reloaded.outcome, 'loaded');
  assert.deepEqual(reloaded.save.collection.favourites, ['cindrel']);
  assert.equal(reloaded.save.progression.xp, oldSave.progression.xp);
});

test('damaged favourites are repaired', () => {
  const save = saveWithStarter();
  save.collection.favourites = ['cindrel', 'cindrel', 'not-real', 4, null, '__proto__'];
  const result = inspectSave(save, NOW);
  assert.equal(result.status, 'repaired');
  assert.deepEqual(result.save.collection.favourites, ['cindrel']);
  assert.deepEqual(inspectSave({ ...createSave(NOW), collection: 'broken' }, NOW).save.collection.favourites, []);
});

test('comparing marks the higher value, and neither on a tie', () => {
  const first = { attributes: { ...getCreature('mosskip').attributes, attack: 10, speed: 30, health: 50 } };
  const second = { attributes: { ...first.attributes, attack: 20, speed: 25 } };
  const row = (id) => compareAttributes(first, second).find((entry) => entry.id === id);
  assert.deepEqual([row('attack').higher, row('speed').higher, row('health').higher], [1, 0, null]);
  assert.deepEqual(row('attack').values, [10, 20]);
});
