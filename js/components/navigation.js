/** Main navigation, drawn as a transit line where each screen is a stop. */
import { html, render } from '../utils/dom.js';
import { icon } from './icons.js';

const STOPS = [
  { id: 'home', label: 'Home' },
  { id: 'collection', label: 'Collection' },
  { id: 'battle', label: 'Battle' },
  { id: 'explore', label: 'Explore' },
  { id: 'sanctuary', label: 'Sanctuary' },
  { id: 'profile', label: 'Profile' },
];

export function renderNavigation(root, activeId) {
  const index = STOPS.findIndex((stop) => stop.id === activeId);
  root.hidden = index < 0;
  if (index < 0) return;
  if (!root.firstElementChild) {
    render(root, html`<ul class="nav__line">${STOPS.map((stop) => html`
      <li><a class="nav__stop" href="#/${stop.id}" data-stop="${stop.id}">
        <span class="nav__node">${icon(stop.id)}</span><span class="nav__label">${stop.label}</span></a></li>`)}
      </ul>`);
  }
  root.style.setProperty('--stop', index);
  for (const link of root.querySelectorAll('[data-stop]')) {
    if (link.dataset.stop === activeId) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
