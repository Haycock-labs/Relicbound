/** Entry point: loads the save, builds the shell and connects the parts. */
import { renderNavigation } from './components/navigation.js';
import { openModal } from './components/modal.js';
import { showToast } from './components/toast.js';
import { APP_ID } from './config.js';
import { isCreatureId } from './data/creatures.js';
import { Router } from './router.js';
import { battleScreen } from './screens/battle.js';
import { battleFightScreen } from './screens/battle-fight.js';
import { battleDeckScreen } from './screens/battle-deck.js';
import { collectionScreen } from './screens/collection.js';
import { compareScreen } from './screens/compare.js';
import { creatureScreen } from './screens/creature.js';
import { exploreScreen } from './screens/explore.js';
import { homeScreen } from './screens/home.js';
import { profileScreen } from './screens/profile.js';
import { sanctuaryScreen } from './screens/sanctuary.js';
import { settingsScreen } from './screens/settings.js';
import { starterScreen } from './screens/starter.js';
import { titleScreen } from './screens/title.js';
import { Store } from './state.js';
import { SaveRepository } from './storage.js';
import { isOpen } from './systems/battle/roster.js';
import { createCloudSync } from './systems/cloud-sync.js';
import { applyPreferences, isMotionReduced, watchSystemMotion } from './systems/preferences.js';
import { registerServiceWorker } from './systems/pwa.js';
import { createSave } from './save/schema.js';
import { html, render } from './utils/dom.js';

/** `open` screens can be visited before a starter has been chosen. */
const ROUTES = [
  { path: 'title', screen: titleScreen, open: true },
  { path: 'starter', screen: starterScreen, open: true },
  { path: 'settings', screen: settingsScreen, open: true },
  { path: 'home', screen: homeScreen },
  { path: 'explore', screen: exploreScreen },
  { path: 'collection', screen: collectionScreen },
  { path: 'collection/:id', screen: creatureScreen },
  { path: 'compare', screen: compareScreen },
  { path: 'compare/:id', screen: compareScreen },
  { path: 'compare/:id/:other', screen: compareScreen },
  { path: 'battle', screen: battleScreen },
  { path: 'battle/fight', screen: battleFightScreen },
  { path: 'battle/:opponent', screen: battleDeckScreen },
  { path: 'sanctuary', screen: sanctuaryScreen },
  { path: 'profile', screen: profileScreen },
];

const LOAD_NOTICES = {
  recovered: ['Your last save was damaged', 'Relicbound has gone back to the save before it. You may have lost the last thing you did.'],
  reset: ['Your save could not be read', 'It was damaged and there was no usable backup, so the game has started fresh. If you downloaded a backup, you can restore it in Settings.'],
  newer: ['Your save is from a newer version', 'To protect it, nothing you do now will be saved. Close every Relicbound tab and open the game again to update.'],
  unreadable: ['Your save cannot be opened right now', 'Your browser would not let the game read its storage. Nothing you do now will be saved. Closing and reopening the game usually fixes this.'],
};

const MINIMUM_SPLASH_MS = 900;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function createChannel(onMessage) {
  if (!('BroadcastChannel' in window)) return { announce() {} };
  const channel = new BroadcastChannel(`${APP_ID}:saves`);
  channel.onmessage = onMessage;
  return { announce: () => channel.postMessage('changed') };
}

function createScreenHost(context) {
  const main = document.getElementById('screen');
  const nav = document.getElementById('nav');
  const backdrop = document.getElementById('backdrop');
  const scrollPositions = new Map();
  let cleanup = null;
  let shownPath = null;
  let transition = null;

  function draw({ route: { screen }, params }) {
    cleanup?.();
    render(main, screen.render(context, params));
    cleanup = screen.mount?.(main, context, params) ?? null;
    renderNavigation(nav, context.store.state.starter ? screen.nav : null);
    backdrop.dataset.scene = screen.scene;
    document.body.dataset.nav = String(!nav.hidden);
  }

  return {
    show(match) {
      const { screen } = match.route;
      if (context.router.previousScreen?.keepScroll) scrollPositions.set(shownPath, main.scrollTop);
      const firstScreen = shownPath === null;
      const apply = () => {
        draw(match);
        main.scrollTop = (screen.keepScroll && scrollPositions.get(match.path)) || 0;
      };
      const title = typeof screen.title === 'function' ? screen.title(match.params, context) : screen.title;
      document.title = `${title} · Relicbound`;
      shownPath = match.path;
      context.router.previousScreen = screen;

      transition?.skipTransition();
      if (firstScreen || !document.startViewTransition || isMotionReduced(context.store.state.settings)) apply();
      else {
        transition = document.startViewTransition(apply);
        transition.ready.catch(() => {}); // Skipped by a newer navigation, which is fine.
        transition.finished.finally(() => { transition = null; });
      }
      if (!firstScreen) main.focus({ preventScroll: true });
    },
    /** Redraws the current screen in place, keeping scroll and focus. */
    refresh(match) {
      const { scrollTop } = main;
      const focusedId = main.contains(document.activeElement) ? document.activeElement.id : '';
      draw(match);
      main.scrollTop = scrollTop;
      if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
    },
  };
}

async function boot() {
  const started = performance.now();
  const repository = await SaveRepository.open();
  const loaded = await repository.load();

  const channel = createChannel(async () => {
    const latest = await repository.load();
    if (!['loaded', 'repaired', 'new'].includes(latest.outcome)) return;
    store.replace(latest.save);
    router.handle();
  });
  const store = new Store(loaded.save, {
    persist: async (save) => { await repository.save(save); channel.announce(); },
    onError: () => { if (!repository.readOnly) showToast('That could not be saved. Your device may be out of space.'); },
  });

  const context = { store, repository, cloud: createCloudSync() };
  const router = new Router({
    routes: ROUTES,
    fallback: 'title',
    guard({ route, params }) {
      const { starter } = store.state;
      if (!route.open && !starter) return 'starter';
      if (route.path === 'starter' && starter) return 'home';
      if (params.id && !isCreatureId(params.id)) return 'collection';
      if (params.opponent && !isOpen(store.state, params.opponent)) return 'battle';
      return null;
    },
    onChange: (match) => host.show(match),
  });
  context.router = router;
  const host = createScreenHost(context);
  context.refresh = () => host.refresh(router.current);
  context.replaceSave = async (save) => {
    const saved = await store.update((draft) => { Object.assign(draft, save, { revision: Math.max(draft.revision, save.revision) }); });
    router.handle();
    return saved;
  };
  context.eraseSave = async () => {
    try {
      await repository.erase();
    } catch {
      showToast('Your progress could not be erased. Please try again.');
      return;
    }
    store.replace(createSave());
    channel.announce();
    router.go('title', { replace: true });
  };

  applyPreferences(store.state.settings);
  store.subscribe((save) => applyPreferences(save.settings));
  watchSystemMotion(() => applyPreferences(store.state.settings));

  await Promise.all([
    Promise.race([document.fonts?.ready, wait(2500)]),
    wait(Math.max(0, MINIMUM_SPLASH_MS - (performance.now() - started))),
  ]);

  document.getElementById('app').hidden = false;
  router.start();
  delete document.documentElement.dataset.booting;
  const splash = document.getElementById('splash');
  splash.classList.add('is-done');
  setTimeout(() => splash.remove(), 600);

  registerServiceWorker((activate) => showToast('A new version of Relicbound is ready.', { action: { label: 'Update', run: activate } }));

  const notice = LOAD_NOTICES[loaded.outcome];
  if (notice) openModal({ title: notice[0], body: html`<p>${notice[1]}</p>`, actions: [{ label: 'Continue', value: 'ok', variant: 'primary' }] });
}

boot().catch((error) => {
  console.error('Relicbound could not start.', error);
  document.getElementById('splash-status').textContent = 'Relicbound could not start. Please reload the page.';
});
