/** Refreshes the file list and revision in service-worker.js. Run with `npm run precache`. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { buildPrecache, formatPrecache, PRECACHE_BLOCK, ROOT } from './precache-list.mjs';

const target = path.join(ROOT, 'service-worker.js');
const source = await readFile(target, 'utf8');
const precache = await buildPrecache();
await writeFile(target, source.replace(PRECACHE_BLOCK, () => formatPrecache(precache)));
console.log(`service-worker.js: ${precache.files.length} files, revision ${precache.revision}`);
