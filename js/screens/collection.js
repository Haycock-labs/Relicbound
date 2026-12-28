/** Collection: the card grid, its filters and search. Opening a card shows its Codex entry. */
import { creatureCard } from '../components/creature-card.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { ELEMENTS } from '../data/elements.js';
import { collectionSummary, DEFAULT_FILTER, filterCollection, isPreviewing } from '../systems/collection.js';
import { html, onAction, render } from '../utils/dom.js';

const STATUSES = { all: 'Everything', discovered: 'Discovered', undiscovered: 'Undiscovered', bonded: 'Bonded' };

/** Kept while the game is open, so coming back from a creature leaves the collection as it was. */
let filter = { ...DEFAULT_FILTER };

function results(save) {
  const entries = filterCollection(save, filter);
  if (entries.length) return html`<ul class="codex__grid">${entries.map(creatureCard)}</ul>`;
  return html`<div class="empty"><p>No creatures match.</p>
    <p>Creatures you have not discovered can only be found by number or element.</p>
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
        <select id="codex-status" class="select" aria-label="Show">${Object.entries(STATUSES).map(([id, label]) =>
          html`<option value="${id}" ${filter.status === id ? 'selected' : ''}>${label}</option>`)}</select>
        <div class="chips" role="group" aria-label="Element">
          <button type="button" class="chip" data-action="element" data-id="all">All</button>
          ${Object.values(ELEMENTS).map((element) => html`<button type="button" class="chip" data-action="element" data-id="${element.id}"
            data-element="${element.id}">${icon(element.id)}${element.name}</button>`)}</div>
      </div>
      <p class="sr-only" id="codex-status-text" role="status"></p>
      <div id="codex-results">${results(save)}</div>
    </section>`;
  },
  mount(root, { store }) {
    const list = root.querySelector('#codex-results');
    const search = root.querySelector('#codex-search');
    const status = root.querySelector('#codex-status');
    const chips = [...root.querySelectorAll('.chip')];
    const markChips = () => chips.forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.id === filter.element)));

    function change(next) {
      filter = { ...filter, ...next };
      markChips();
      render(list, results(store.state));
      const count = list.querySelectorAll('.card').length;
      root.querySelector('#codex-status-text').textContent = `${count} ${count === 1 ? 'creature' : 'creatures'} shown`;
    }

    markChips();
    search.addEventListener('input', () => change({ query: search.value }));
    search.addEventListener('keydown', (event) => { if (event.key === 'Enter') search.blur(); });
    status.addEventListener('change', () => change({ status: status.value }));
    onAction(root.querySelector('.codex'), {
      element: (chip) => change({ element: chip.dataset.id }),
      clear() {
        search.value = '';
        status.value = 'all';
        change(DEFAULT_FILTER);
        search.focus();
      },
    });
  },
};
