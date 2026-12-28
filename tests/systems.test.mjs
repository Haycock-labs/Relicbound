import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchRoute } from '../js/router.js';
import { createSave } from '../js/save/schema.js';
import { compareSaves, createCloudSync } from '../js/systems/cloud-sync.js';
import { bondRank, canShareEvening, EVENING_BOND, EVENING_XP, shareEvening, societyRank, xpForRank } from '../js/systems/progression.js';
import { escapeHtml, html } from '../js/utils/dom.js';
import { saveWithStarter } from './helpers.mjs';

test('an evening can be shared once per local day', () => {
  const save = saveWithStarter();
  const tonight = new Date(2026, 11, 28, 23, 59);
  assert.equal(shareEvening(save, tonight), true);
  assert.equal(shareEvening(save, tonight), false);
  assert.equal(canShareEvening(save, new Date(2026, 11, 29, 0, 1)), true);
  assert.equal(save.collection.owned[0].bond, EVENING_BOND);
  assert.equal(save.progression.xp, EVENING_XP);
});

test('an evening needs a companion', () => assert.equal(shareEvening(createSave()), false));

test('Society rank matches its thresholds', () => {
  assert.deepEqual([1, 2, 3, 4].map(xpForRank), [0, 40, 120, 240]);
  assert.deepEqual(societyRank(39), { rank: 1, current: 39, needed: 40 });
  assert.deepEqual(societyRank(40), { rank: 2, current: 0, needed: 80 });
});

test('bond ranks cover the whole scale', () => assert.deepEqual([0, 20, 99, 100].map(bondRank), ['New bond', 'Familiar', 'Devoted', 'Relicbound']));

test('routes match exactly and decode parameters', () => {
  const routes = [{ path: 'home' }, { path: 'collection/:id' }];
  assert.equal(matchRoute(routes, '#/home').route.path, 'home');
  assert.deepEqual(matchRoute(routes, '#/collection/mosskip').params, { id: 'mosskip' });
  for (const hash of ['', '#/', '#/missing', '#/home/extra', '#/collection/%E0%A4%A']) assert.equal(matchRoute(routes, hash), null, hash);
});

test('templates escape values, including names a player types', () => {
  assert.equal(String(html`<p title="${'"x"'}">${'<img onerror=1>'}</p>`), '<p title="&quot;x&quot;">&lt;img onerror=1&gt;</p>');
  assert.equal(String(html`${[html`<b>1</b>`, '<']}${null}${false}${0}`), '<b>1</b>&lt;0');
  assert.equal(escapeHtml("'"), '&#39;');
});

test('cloud sync reports that it is not connected and refuses to pretend', async () => {
  const cloud = createCloudSync();
  assert.equal(cloud.status, 'not-connected');
  await assert.rejects(cloud.push({}, 0), /not connected/);
  await assert.rejects(cloud.pull(), /not connected/);
});

test('save comparison asks the player when both sides changed', () => {
  const local = { ...createSave(), revision: 5 };
  const at = (revision) => ({ ...local, revision });
  assert.equal(compareSaves(local, null, 0), 'push');
  assert.equal(compareSaves(local, at(5), 5), 'in-sync');
  assert.equal(compareSaves(local, at(4), 4), 'push');
  assert.equal(compareSaves(at(4), at(6), 4), 'pull');
  assert.equal(compareSaves(local, at(6), 4), 'conflict');
  assert.equal(compareSaves(local, createSave(), 5), 'conflict');
});
