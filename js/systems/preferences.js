/** Applies player settings to the page. */
const systemReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export const isMotionReduced = (settings) =>
  settings.motion === 'reduced' || (settings.motion === 'system' && systemReduced.matches);

export function applyPreferences(settings) {
  const root = document.documentElement;
  root.dataset.motion = isMotionReduced(settings) ? 'reduced' : 'full';
  root.dataset.text = settings.textSize;
  root.dataset.ambience = settings.ambience;
}

export const watchSystemMotion = (listener) => systemReduced.addEventListener('change', listener);
