/*
 * Offline shell. It stores a fixed list of the game's own public files and nothing else:
 * no other origin, no signed requests, no API responses and no player data.
 *
 * REVISION and FILES are written by `npm run precache`. Run it after changing any game file.
 * A test fails if they are out of date.
 */
/* precache:start */
const REVISION = '6f2e24329d8d';
const FILES = [
  'assets/backgrounds/battle.svg',
  'assets/backgrounds/city.svg',
  'assets/backgrounds/sanctuary.svg',
  'assets/cards/frames/relic-frame.webp',
  'assets/creatures/brollop/brollop-card.webp',
  'assets/creatures/cindrel/cindrel-card.webp',
  'assets/creatures/cindrel/cindrel-scene.webp',
  'assets/creatures/clinkerjaw/clinkerjaw-card.webp',
  'assets/creatures/cobblet/cobblet-card.webp',
  'assets/creatures/drainmaw/drainmaw-card.webp',
  'assets/creatures/gantrix/gantrix-card.webp',
  'assets/creatures/hackmare/hackmare-card.webp',
  'assets/creatures/hushbell/hushbell-card.webp',
  'assets/creatures/keelhaunt/keelhaunt-card.webp',
  'assets/creatures/latchet/latchet-card.webp',
  'assets/creatures/marrowick/marrowick-card.webp',
  'assets/creatures/meridrake/meridrake-card.webp',
  'assets/creatures/mildread/mildread-card.webp',
  'assets/creatures/mosskip/mosskip-card.webp',
  'assets/creatures/mosskip/mosskip-scene.webp',
  'assets/creatures/noxling/noxling-card.webp',
  'assets/creatures/noxling/noxling-scene.webp',
  'assets/creatures/panewhorl/panewhorl-card.webp',
  'assets/creatures/potkin/potkin-card.webp',
  'assets/creatures/puddlemote/puddlemote-card.webp',
  'assets/creatures/shuttersloth/shuttersloth-card.webp',
  'assets/creatures/smoulderpip/smoulderpip-card.webp',
  'assets/creatures/squabble/squabble-card.webp',
  'assets/creatures/strikehare/strikehare-card.webp',
  'assets/creatures/tenebrick/tenebrick-card.webp',
  'assets/creatures/tickspindle/tickspindle-card.webp',
  'assets/creatures/topiarch/topiarch-card.webp',
  'assets/creatures/tramcoil/tramcoil-card.webp',
  'assets/creatures/trunkcall/trunkcall-card.webp',
  'assets/creatures/wadelight/wadelight-card.webp',
  'assets/creatures/wickmoth/wickmoth-card.webp',
  'assets/creatures/withypede/withypede-card.webp',
  'assets/fonts/grenze-gotisch-latin-wght-normal.woff2',
  'assets/fonts/instrument-sans-latin-wght-normal.woff2',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/ui/chevron.svg',
  'assets/ui/emblem.svg',
  'css/base.css',
  'css/battle.css',
  'css/browse.css',
  'css/codex.css',
  'css/components.css',
  'css/layout.css',
  'css/screens.css',
  'css/tokens.css',
  'index.html',
  'js/app.js',
  'js/components/battle-card.js',
  'js/components/creature-card.js',
  'js/components/creature-parts.js',
  'js/components/icons.js',
  'js/components/modal.js',
  'js/components/navigation.js',
  'js/components/screen-header.js',
  'js/components/toast.js',
  'js/config.js',
  'js/data/abilities.js',
  'js/data/charms.js',
  'js/data/creatures.js',
  'js/data/creatures/cute.js',
  'js/data/creatures/starters.js',
  'js/data/creatures/strange.js',
  'js/data/creatures/terrifying.js',
  'js/data/districts.js',
  'js/data/elements.js',
  'js/data/looks.js',
  'js/data/opponents.js',
  'js/router.js',
  'js/save/adapters.js',
  'js/save/migrations.js',
  'js/save/schema.js',
  'js/screens/battle-deck.js',
  'js/screens/battle-fight.js',
  'js/screens/battle.js',
  'js/screens/collection.js',
  'js/screens/compare.js',
  'js/screens/creature.js',
  'js/screens/explore.js',
  'js/screens/home.js',
  'js/screens/profile.js',
  'js/screens/sanctuary.js',
  'js/screens/settings.js',
  'js/screens/starter.js',
  'js/screens/title.js',
  'js/state.js',
  'js/storage.js',
  'js/systems/battle-rules.js',
  'js/systems/battle/engine.js',
  'js/systems/battle/opponent.js',
  'js/systems/battle/roster.js',
  'js/systems/card-levels.js',
  'js/systems/cloud-sync.js',
  'js/systems/collection.js',
  'js/systems/preferences.js',
  'js/systems/progression.js',
  'js/systems/pwa.js',
  'js/utils/dom.js',
  'js/utils/formatting.js',
  'js/utils/validation.js',
  'manifest.webmanifest',
];
/* precache:end */

const PREFIX = 'relicbound-shell-';
const CACHE = PREFIX + REVISION;
const SCOPE = new URL('./', self.location).href;
const INDEX = new URL('index.html', SCOPE).href;
const KNOWN = new Set(FILES.map((file) => new URL(file, SCOPE).href));

self.addEventListener('install', (event) => {
  // `reload` skips the browser's HTTP cache, so one version never mixes with another.
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll([...KNOWN].map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // Other projects on the same github.io address have caches too. Only touch our own.
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate-update') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';

  if (request.mode === 'navigate') {
    if (url.href === SCOPE || url.href === INDEX) event.respondWith(fromCache(INDEX, request));
    return;
  }
  if (KNOWN.has(url.href)) event.respondWith(fromCache(url.href, request));
});

async function fromCache(key, request) {
  const cache = await caches.open(CACHE);
  return await cache.match(key) ?? fetch(request);
}
