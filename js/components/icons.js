/** Original line icons on a 24 unit grid. They inherit the current text colour. */
import { html, raw } from '../utils/dom.js';

const PATHS = {
  home: '<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5V14h4v5.5"/>',
  explore: '<path d="M4 17h4.5l7-10H20"/><path d="M4 7h4.5l2 3M13.5 14l2 3H20"/><circle cx="4" cy="17" r="1.5"/><circle cx="20" cy="7" r="1.5"/>',
  collection: '<path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v12.5H7a2 2 0 0 1-2-2Z"/><path d="M5 17.5a2 2 0 0 1 2-2h12"/><path d="m12 7 2.2 3L12 13l-2.2-3Z"/>',
  battle: '<ellipse cx="12" cy="16.5" rx="8.5" ry="3.5"/><path d="M6 4l5 8M18 4l-5 8"/><path d="M8.2 11.5 11 9.7M15.8 11.5 13 9.7"/>',
  sanctuary: '<path d="M4.5 20v-8.5C4.5 7.5 8 5 12 4c4 1 7.5 3.5 7.5 7.5V20Z"/><path d="M12 4v16M4.5 12.5h15M8.2 20V9.5M15.8 20V9.5"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  profile: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',
  health: '<path d="M12 20C6 15.5 3.5 12.5 3.5 9A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 20.5 9c0 3.5-2.5 6.5-8.5 11Z"/>',
  attack: '<path d="M20 4 9.5 14.5M6 11l7 7M8.5 15.5 4 20"/>',
  defence: '<path d="M12 3.5 19 6v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z"/>',
  speed: '<path d="M4 6.5 9.5 12 4 17.5M12 6.5l5.5 5.5-5.5 5.5"/>',
  back: '<path d="M14.5 5 7.5 12l7 7"/>',
  next: '<path d="m9.5 5 7 7-7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  star: '<path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z"/>',
  compare: '<path d="M8 4.5v15M16 4.5v15"/><path d="M4.5 8 8 4.5 11.5 8M12.5 16l3.5 3.5 3.5-3.5"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  bond: '<path d="m12 3 3.5 9L12 21l-3.5-9Z"/><path d="M8 9.2c-2.6.7-4.5 1.9-4.5 3.3 0 2 3.8 3.3 8.5 3.3s8.5-1.3 8.5-3.3c0-1.4-1.9-2.6-4.5-3.3"/>',
  evening: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/><path d="M16.5 4v4M14.5 6h4"/>',
  verdant: '<path d="M12 21v-9"/><path d="M12 13C6.5 13 4.5 9 5 4.5 9.5 5 12 8 12 13Z"/><path d="M12 16c0-4 2.5-6.5 7-6.5 0 4-2.5 6.5-7 6.5Z"/>',
  ember: '<path d="M12 3c.5 4 5.5 6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.5-4 2.5-5 .3 1.5 1 2.3 1.8 2.5C10.5 8.5 10.5 5.5 12 3Z"/><path d="M12 19.5v-3"/>',
  umbral: '<path d="M17.5 16.5A7.5 7.5 0 1 1 11 4.2a6 6 0 0 0 6.5 12.3Z"/><path d="M18 5v3M16.5 6.5h3"/>',
  tidal: '<path d="M3.5 9c2.8-3 5.7-3 8.5 0s5.7 3 8.5 0"/><path d="M3.5 15c2.8-3 5.7-3 8.5 0s5.7 3 8.5 0"/>',
  volt: '<path d="M13.5 3 6 13.5h5L10 21l8-11h-5.5Z"/>',
  lumen: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.7 5.7l1.7 1.7M16.6 16.6l1.7 1.7M18.3 5.7l-1.7 1.7M7.4 16.6l-1.7 1.7"/>',
  neutral: '<path d="M12 3.5 20 8v8l-8 4.5L4 16V8Z"/><circle cx="12" cy="12" r="2.6"/>',
};

export const icon = (name, className = '') =>
  html`<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${raw(PATHS[name] ?? '')}</svg>`;
