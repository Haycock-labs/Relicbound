/** Service worker registration, updates and the install prompt. */
import { assetUrl } from '../utils/dom.js';

let installEvent = null;

const isLocal = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

/**
 * On localhost the worker stays off, so edits show up on reload. Add ?sw=1 to test offline use there.
 */
export async function registerServiceWorker(onUpdateReady) {
  if (!('serviceWorker' in navigator)) return;
  if (isLocal() && !new URLSearchParams(location.search).has('sw')) return;
  const { serviceWorker } = navigator;
  const hadController = Boolean(serviceWorker.controller);
  let reloading = false;
  serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return; // The first install takes control without a reload.
    reloading = true;
    location.reload();
  });

  try {
    const registration = await serviceWorker.register(assetUrl('service-worker.js'), {
      scope: assetUrl('./'), updateViaCache: 'none',
    });
    const offer = (worker) => onUpdateReady(() => worker.postMessage('activate-update'));
    if (registration.waiting && hadController) offer(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && serviceWorker.controller) offer(worker);
      });
    });
  } catch (error) {
    console.warn('Relicbound: offline play is unavailable.', error.message);
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installEvent = event;
  window.dispatchEvent(new Event('relicbound:installable'));
});
window.addEventListener('appinstalled', () => { installEvent = null; });

export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** 'installed' | 'prompt' (browser can ask) | 'ios' (Share menu) | 'manual' */
export function installState() {
  if (isInstalled()) return 'installed';
  if (installEvent) return 'prompt';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios ? 'ios' : 'manual';
}

export async function promptInstall() {
  const event = installEvent;
  installEvent = null;
  await event?.prompt();
}

/** Asks the browser not to clear the save when space runs low. */
export const requestPersistentStorage = async () => {
  try { return await navigator.storage?.persist?.() ?? false; } catch { return false; }
};
