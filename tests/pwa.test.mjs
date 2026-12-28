import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { buildPrecache, formatPrecache, PRECACHE_BLOCK, ROOT } from '../tools/precache-list.mjs';

const read = (file) => readFile(path.join(ROOT, file), 'utf8');
const exists = (file) => access(path.join(ROOT, file));
const precache = await buildPrecache();

test('the offline file list is up to date (run `npm run precache` if this fails)', async () => {
  const [block] = (await read('service-worker.js')).replace(/\r\n/g, '\n').match(PRECACHE_BLOCK);
  assert.equal(block, formatPrecache(precache));
});

test('the offline shell stays a sensible size and leaves out source artwork', () => {
  assert.ok(precache.files.length < 200);
  assert.ok(!precache.files.some((file) => /art-source|^tests|^tools|^docs|\.md$/.test(file)));
});

test('the manifest is installable from any folder', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  // A relative `id` resolves against the whole github.io address, so it would clash between projects.
  assert.equal(manifest.id, undefined);
  for (const { src, sizes, type } of manifest.icons) {
    const file = await readFile(path.join(ROOT, src));
    assert.equal(type, 'image/png');
    assert.equal(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, sizes, src);
  }
  assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));
});

test('no path assumes the site is at the root of its domain', async () => {
  for (const file of precache.files.filter((name) => /\.(html|css|js|webmanifest)$/.test(name))) {
    assert.doesNotMatch(await read(file), /(?:src|href)="\/(?!\/)|url\(["']?\/|from '\/|import\('\//, file);
  }
});

test('every file named by the page, styles and modules exists', async () => {
  const page = await read('index.html');
  for (const [, link] of page.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) await exists(link);
  for (const file of precache.files.filter((name) => name.endsWith('.css'))) {
    for (const [, link] of (await read(file)).matchAll(/url\("([^"]+)"\)/g)) await exists(path.join(path.dirname(file), link));
  }
  for (const file of precache.files.filter((name) => name.endsWith('.js'))) {
    const source = await read(file);
    for (const [, link] of source.matchAll(/from '(\.[^']+)'/g)) await exists(path.join(path.dirname(file), link));
    for (const [, link] of source.matchAll(/assetUrl\('(assets\/[^']+)'\)/g)) await exists(link);
  }
});

test('the game loads nothing from other servers and holds no secrets', async () => {
  for (const file of precache.files.filter((name) => /\.(html|css|js)$/.test(name))) {
    const source = await read(file);
    assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org)/, file);
    assert.doesNotMatch(source, /service_role|sk_live|sk_test|eyJ[A-Za-z0-9_-]{20}/, file);
  }
});
