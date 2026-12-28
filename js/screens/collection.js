/** Collection: the card grid, its filters and search. Opening a card shows its Codex entry. */
import { creatureCard } from '../components/creature-card.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { ELEMENTS, RARITIES, ROLES } from '../data/elements.js';
import { collectionSummary, DEFAULT_FILTER, filterCollection, isPreviewing, sortCollection } from '../systems/collection.js';
import { html, onAction, render } from '../utils/dom.js';

const STATUSES = { all: 'Everything', discovered: 'Discovered', undiscovered: 'Undiscovered', bonded: 'Bonded', favourites: 'Favourites' };
const RARITY_OPTIONS = { all: 'Any rarity', ...Object.fromEntries(Object.values(RARITIES).map(({ id, name }) => [id, name])) };
const ROLE_OPTIONS = { all: 'Any role', ...ROLES };
const ORDERS = { number: 'Number', name: 'Name, A to Z', level: 'Highest level', rarity: 'Highest rarity' };

/** Kept while the game is open, so coming back from a creature leaves the collection as it was. */
let filter = { ...DEFAULT_FILTER };
let order = 'number';
let panelOpen = false;

const picker = (id, label, options, selected) => html`<label class="picker"><span>${label}</span>
  <select id="codex-${id}" class="select" data-picker="${id}">${Object.entries(options).map(([value, name]) =>
    html`<option value="${value}" ${value === selected ? 'selected' : ''}>${name}</option>`)}</select></label>`;

/** How many choices are tucked away in the panel, so a closed panel never hides why cards are missing. */
const panelCount = () => ['status', 'rarity', 'role'].filter((key) => filter[key] !== 'all').length;
const isFiltered = () => Object.keys(DEFAULT_FILTER).some((key) => filter[key].trim() !== DEFAULT_FILTER[key]);

function results(save) {
  const entries = sortCollection(filterCollection(save, filter), order);
  if (entries.length) return html`<ul class="codex__grid">${entries.map(creatureCard)}</ul>`;
  const noFavourites = filter.status === 'favourites' && !filterCollection(save, { status: 'favourites' }).length;
  return html`<div class="empty">${noFavourites
    ? html`<p>No favourites yet.</p><p>Open a creature you have discovered and choose Favourite to keep it here.</p>`
    : html`<p>No creatures match.</p><p>Creatures you have not discovered can only be found by number or element.</p>`}
    <button type="button" class="button button--secondary" data-action="clear">Clear filters</button></div>`;
}

export const collectionScreen = {
  title: 'Collection',
  nav: 'collection',
  scene: 'plain',
  keepScroll: true,
  render({ store }) {
    const save = store.state;
    const { discovered, total } = collectionSummary(save);
    return html`<section class="page codex">
      ${screenHeader({ title: 'Collection', trailing: html`<p class="codex__count"><strong>${discovered}</strong><span>of ${total} discovered</span></p>` })}
      ${isPreviewing(save) ? html`<p class="notice"><span><strong>Codex preview is on.</strong> Every entry is visible, and your real progress is unchanged. You can turn it off in <a href="#/settings">Settings</a>.</span></p>` : ''}
      <div class="codex__tools">
        <div class="search" role="search">${icon('search')}
          <input id="codex-search" type="search" aria-label="Search by name or number" placeholder="Search" value="${filter.query}"
            autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></div>
        <button type="button" class="button button--secondary codex__toggle" id="codex-toggle" data-action="panel" aria-controls="codex-panel">
          ${icon('filter')}Filters<span class="codex__badge" hidden></span></button>
        <div class="codex__panel" id="codex-panel">
          ${picker('order', 'Sort by', ORDERS, order)}
          ${picker('status', 'Show', STATUSES, filter.status)}
          ${picker('rarity', 'Rarity', RARITY_OPTIONS, filter.rarity)}
          ${picker('role', 'Role', ROLE_OPTIONS, filter.role)}</div>
        <div class="chips" role="group" aria-label="Element">
          <button type="button" class="chip" data-action="element" data-id="all">All</button>
          ${Object.values(ELEMENTS).map((element) => html`<button type="button" class="chip" data-action="element" data-id="${element.id}"
            data-element="${element.id}">${icon(element.id)}${element.name}</button>`)}</div>
      </div>
      <div class="codex__summary"><p id="codex-status-text" role="status" tabindex="-1"></p>
        <button type="button" class="button button--small button--quiet" id="codex-clear" data-action="clear" aria-label="Clear filters">Clear</button>
        <a class="button button--small button--secondary" href="#/compare">${icon('compare')}Compare</a></div>
      <div id="codex-results">${results(save)}</div>
    </section>`;
  },
  mount(root, { store }) {
    const list = root.querySelector('#codex-results');
    const search = root.querySelector('#codex-search');
    const pickers = [...root.querySelectorAll('[data-picker]')];
    const chips = [...root.querySelectorAll('.chip')];
    const toggle = root.querySelector('#codex-toggle');
    const badge = toggle.querySelector('.codex__badge');

    /** Brings everything around the cards in line with the current choices. */
    function sync() {
      chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.id === filter.element)));
      const hiddenChoices = panelCount();
      toggle.setAttribute('aria-expanded', String(panelOpen));
      root.querySelector('#codex-panel').classList.toggle('is-open', panelOpen);
      badge.hidden = hiddenChoices === 0;
      render(badge, html`${hiddenChoices}<span class="sr-only"> filters on</span>`);
      root.querySelector('#codex-clear').hidden = !isFiltered();
      const count = list.querySelectorAll('.card').length;
      root.querySelector('#codex-status-text').textContent = `${count} ${count === 1 ? 'creature' : 'creatures'}`;
    }

    function change(next) {
      filter = { ...filter, ...next };
      render(list, results(store.state));
      sync();
    }

    sync();
    search.addEventListener('input', () => change({ query: search.value }));
    search.addEventListener('keydown', (event) => { if (event.key === 'Enter') search.blur(); });
    pickers.forEach((select) => select.addEventListener('change', () => {
      if (select.dataset.picker === 'order') { order = select.value; change({}); }
      else change({ [select.dataset.picker]: select.value });
    }));
    onAction(root.querySelector('.codex'), {
      element: (chip) => change({ element: chip.dataset.id }),
      panel() { panelOpen = !panelOpen; sync(); },
      clear() {
        search.value = '';
        pickers.forEach((select) => { if (select.dataset.picker !== 'order') select.value = 'all'; });
        change(DEFAULT_FILTER);
        root.querySelector('#codex-status-text').focus();
      },
    });
  },
};
