/**
 * Local server that copies how GitHub Pages serves a project: from /Relicbound/, not from the root.
 * Run with `npm start`, or `npm start -- 9000` for another port.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BASE = '/Relicbound/';
const PORT = Number(process.argv[2] ?? 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  const notFound = () => { response.writeHead(404, { 'content-type': 'text/plain' }); response.end('Not found'); };
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/' || pathname === BASE.slice(0, -1)) { response.writeHead(302, { location: BASE }); response.end(); return; }
    if (!pathname.startsWith(BASE)) { notFound(); return; }
    const relative = decodeURIComponent(pathname.slice(BASE.length)) || 'index.html';
    const file = path.resolve(ROOT, relative);
    if (!file.startsWith(ROOT) || relative.split('/').some((part) => part.startsWith('.')) || !(await stat(file)).isFile()) { notFound(); return; }
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  } catch {
    notFound();
  }
}).listen(PORT, () => console.log(`Relicbound is running at http://localhost:${PORT}${BASE}`));
