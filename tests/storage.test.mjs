import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LocalStorageAdapter, MemoryAdapter } from '../js/save/adapters.js';
import { createSave, SAVE_VERSION } from '../js/save/schema.js';
import { Store } from '../js/state.js';
import { parseSaveFile, SaveRepository } from '../js/storage.js';
import { chooseStarter, getCompanion } from '../js/systems/collection.js';
import { fakeLocalStorage, NOW, saveWithStarter } from './helpers.mjs';

const open = (adapter) => new SaveRepository(adapter, { now: () => NOW });

for (const [name, create] of [['memory', () => new MemoryAdapter()], ['localStorage', () => new LocalStorageAdapter(fakeLocalStorage())]]) {
  test(`${name}: starter, profile, progress and settings survive a reload`, async () => {
    const adapter = create();
    const first = open(adapter);
    const loaded = await first.load();
    assert.equal(loaded.outcome, 'new');

    const store = new Store(loaded.save, { persist: (save) => first.save(save), now: () => NOW });
    assert.equal(await store.update((save) => { chooseStarter(save, 'cindrel', NOW); }), true);
    await store.update((save) => { save.profile.name = 'Luke'; save.progression.xp = 60; save.settings.textSize = 'large'; });

    const reloaded = await open(adapter).load();
    assert.equal(reloaded.outcome, 'loaded');
    assert.deepEqual(reloaded.save, store.state);
    assert.equal(getCompanion(reloaded.save).creature.id, 'cindrel');
    assert.equal(reloaded.save.revision, 2);
  });
}

test('a damaged save falls back to the backup and keeps the damaged copy', async () => {
  const adapter = new MemoryAdapter();
  const repository = open(adapter);
  const save = saveWithStarter();
  await repository.save(save);
  await repository.save({ ...save, revision: 1 });
  await adapter.put({ current: 'garbage' });

  const result = await open(adapter).load();
  assert.equal(result.outcome, 'recovered');
  assert.deepEqual(result.save, save);
  assert.equal(await adapter.get('rejected'), 'garbage');
});

test('the very first save already has a backup', async () => {
  const adapter = new MemoryAdapter();
  await open(adapter).save(saveWithStarter('noxling'));
  await adapter.put({ current: { broken: true } });
  const result = await open(adapter).load();
  assert.equal(result.outcome, 'recovered');
  assert.equal(result.save.starter.creatureId, 'noxling');
});

test('saving after a recovery never replaces the backup with damaged data', async () => {
  const save = saveWithStarter();
  const adapter = new MemoryAdapter({ current: null, backup: save });
  const repository = open(adapter);
  const { save: recovered } = await repository.load();
  await repository.save({ ...recovered, revision: 5 });
  assert.deepEqual(await adapter.get('backup'), save);
  assert.equal((await adapter.get('current')).revision, 5);
});

test('nothing usable gives a playable new game instead of an error', async () => {
  for (const current of ['{', 42, [], {}, { app: 'relicbound', version: 1 }]) {
    const result = await open(new MemoryAdapter({ current })).load();
    assert.equal(result.outcome, 'reset', JSON.stringify(current));
    assert.equal(result.save.starter, null);
  }
});

test('a save from a newer version is never overwritten', async () => {
  const newer = { ...saveWithStarter(), version: SAVE_VERSION + 1 };
  const adapter = new MemoryAdapter({ current: newer });
  const repository = open(adapter);
  assert.equal((await repository.load()).outcome, 'newer');
  await assert.rejects(repository.save(createSave()), /read-only/);
  assert.deepEqual(await adapter.get('current'), newer);
});

test('storage that cannot be read is reported and left untouched', async () => {
  const adapter = new MemoryAdapter();
  adapter.get = async () => { throw new Error('denied'); };
  const repository = open(adapter);
  assert.equal((await repository.load()).outcome, 'unreadable');
  await assert.rejects(repository.save(createSave()));
});

test('a failed write is reported, and the next one still works', async () => {
  const adapter = new MemoryAdapter();
  const repository = open(adapter);
  const put = adapter.put.bind(adapter);
  const errors = [];
  const store = new Store(createSave(NOW), { persist: (save) => repository.save(save), onError: (error) => errors.push(error.message) });
  adapter.put = async () => { throw new Error('full'); };
  assert.equal(await store.update((save) => { save.profile.name = 'A'; }), false);
  adapter.put = put;
  assert.equal(await store.update((save) => { save.profile.name = 'B'; }), true);
  assert.deepEqual(errors, ['full']);
  assert.equal((await adapter.get('current')).profile.name, 'B');
});

test('quick saves are written in order', async () => {
  const adapter = new MemoryAdapter();
  const put = adapter.put.bind(adapter);
  let delay = 15;
  adapter.put = async (entries) => { const wait = delay; delay -= 5; await new Promise((resolve) => { setTimeout(resolve, wait); }); await put(entries); };
  const repository = open(adapter);
  const save = createSave(NOW);
  await Promise.all([1, 2, 3].map((revision) => repository.save({ ...save, revision })));
  assert.equal((await adapter.get('current')).revision, 3);
  assert.equal((await adapter.get('backup')).revision, 2);
});

test('erasing clears every slot', async () => {
  const adapter = new MemoryAdapter();
  const repository = open(adapter);
  await repository.save(saveWithStarter());
  await repository.erase();
  assert.equal((await open(adapter).load()).outcome, 'new');
});

test('the store cancels without saving when a change returns false', async () => {
  const store = new Store(createSave(NOW), { persist: () => assert.fail('should not save') });
  const before = store.state;
  assert.equal(await store.update((save) => { save.profile.name = 'No'; return false; }), false);
  assert.equal(store.state, before);
});

test('a backup file can be restored, and bad files are refused with a reason', () => {
  const save = saveWithStarter();
  assert.deepEqual(parseSaveFile(JSON.stringify(save)).save, save);
  assert.equal(parseSaveFile('not json').status, 'invalid');
  assert.equal(parseSaveFile('{"app":"another-game","version":1}').status, 'invalid');
  assert.equal(parseSaveFile('x'.repeat(2_000_001)).status, 'invalid');
  assert.equal(parseSaveFile(JSON.stringify({ ...save, version: 99 })).status, 'newer');
});
