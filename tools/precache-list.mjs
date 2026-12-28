/** Works out which files belong in the offline shell, and a revision that changes whenever they do. */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
const FOLDERS = ['assets', 'css', 'js'];
const SKIPPED = [/^assets\/creatures\/source\//, /\.txt$/, /(^|\/)\./];

export async function buildPrecache() {
  const files = ['index.html', 'manifest.webmanifest'];
  for (const folder of FOLDERS) {
    const entries = await readdir(path.join(ROOT, folder), { recursive: true, withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile()) files.push(path.relative(ROOT, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
    }
  }
  const list = files.filter((file) => !SKIPPED.some((pattern) => pattern.test(file))).sort();
  const hash = createHash('sha256');
  for (const file of list) {
    let content = await readFile(path.join(ROOT, file));
    // Git may check text files out with Windows line endings; the revision should not depend on that.
    if (!/\.(png|webp|woff2)$/.test(file)) content = content.toString('utf8').replace(/\r\n/g, '\n');
    hash.update(file).update('\0').update(content).update('\0');
  }
  return { files: list, revision: hash.digest('hex').slice(0, 12) };
}

export const formatPrecache = ({ files, revision }) => `/* precache:start */
const REVISION = '${revision}';
const FILES = [
${files.map((file) => `  '${file}',`).join('\n')}
];
/* precache:end */`;

export const PRECACHE_BLOCK = /\/\* precache:start \*\/[\s\S]*?\/\* precache:end \*\//;
