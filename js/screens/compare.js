/** Compare: two creatures side by side. Only creatures the player can see may be chosen. */
import { creatureArt, elementTag, moveFacts, rarityLine, roleList } from '../components/creature-parts.js';
import { screenHeader } from '../components/screen-header.js';
import { ABILITY_SLOTS, getAbility } from '../data/abilities.js';
import { CREATURES, getCreature } from '../data/creatures.js';
import { compareAttributes, getCompanion, getOwned, isRevealed } from '../systems/collection.js';
import { html, render } from '../utils/dom.js';
import { clampPercent } from '../utils/formatting.js';

const SIDES = ['First creature', 'Second creature'];

/** Reads the address. Hidden, unknown and repeated creatures are treated as not chosen. */
function chosenFrom(save, { id, other }) {
  const usable = (creatureId) => (getCreature(creatureId) && isRevealed(save, creatureId) ? creatureId : null);
  const first = usable(id ?? getCompanion(save)?.creature.id);
  const second = usable(other);
  return [first, second === first ? null : second];
}

const picker = (save, chosen, side) => {
  const options = CREATURES.filter((creature) => isRevealed(save, creature.id)).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return html`<select id="compare-${side}" class="select" data-side="${side}" aria-label="${SIDES[side]}">
    <option value="" ${chosen[side] ? '' : 'selected'}>Choose</option>
    ${options.map(({ id, name }) => html`<option value="${id}" ${id === chosen[side] ? 'selected' : ''}
      ${id === chosen[1 - side] ? 'disabled' : ''}>${name}</option>`)}</select>`;
};

const summary = (save, id) => {
  if (!id) return html`<div class="compare__creature compare__creature--empty"><p>Choose a creature above</p></div>`;
  const creature = getCreature(id);
  const levels = getOwned(save, id).map((entry) => entry.level);
  return html`<div class="compare__creature" data-element="${creature.element}">
    ${creatureArt(creature)}<h2><a href="#/collection/${id}">${creature.name}</a></h2>
    ${elementTag(creature.element)}${rarityLine(creature.rarity)}
    <p>${roleList(creature.roles)}</p><p>${levels.length ? `Your level: ${Math.max(...levels)}` : 'Not bonded'}</p></div>`;
};

const attributeCell = (creature, { values, max, higher }, side) => html`<td data-element="${creature.element}" class="${higher === side ? 'is-higher' : ''}">
  <span class="compare__value"><b>${values[side]}</b><i aria-hidden="true"></i>${higher === side ? html`<span class="sr-only">, higher</span>` : ''}
    <span class="compare__track" aria-hidden="true"><span style="--value:${clampPercent(values[side], max)}%"></span></span></span></td>`;

const abilityCell = (id) => {
  const ability = getAbility(id);
  return html`<li data-element="${ability.element}"><h4>${ability.name}</h4>
    <p>${ability.description}</p>${ability.slot === 'passive' ? '' : html`<p class="compare__facts">${moveFacts(ability)}</p>`}</li>`;
};

const details = (first, second) => html`
  <section class="compare__section"><h2>Attributes</h2>
    <table class="compare__table"><thead class="sr-only"><tr><th scope="col">${first.name}</th><th scope="col">Attribute</th><th scope="col">${second.name}</th></tr></thead>
      <tbody>${compareAttributes(first, second).map((row) => html`<tr>${attributeCell(first, row, 0)}<th scope="row">${row.name}</th>${attributeCell(second, row, 1)}</tr>`)}</tbody></table>
    <p class="hint">Starting values, before any levels. An arrow marks the higher one.</p></section>
  <section class="compare__section"><h2>Attacks and abilities</h2>
    ${first.abilities.map((id, index) => html`<h3>${ABILITY_SLOTS[getAbility(id).slot]}</h3>
      <ul class="compare__pair">${abilityCell(id)}${abilityCell(second.abilities[index])}</ul>`)}</section>`;

const comparison = (save, chosen) => {
  const [first, second] = chosen.map((id) => id && getCreature(id));
  return html`<div class="compare__pair">${chosen.map((id) => summary(save, id))}</div>
    ${first && second ? details(first, second) : html`<p class="hint">Only creatures you have discovered can be compared.</p>`}`;
};

export const compareScreen = {
  title: 'Compare',
  nav: 'collection',
  scene: 'plain',
  render({ store }, params) {
    const save = store.state;
    const chosen = chosenFrom(save, params);
    return html`<section class="page compare">
      ${screenHeader({ title: 'Compare', back: { path: 'collection', label: 'Collection' } })}
      <div><div class="compare__pair compare__pickers">${[0, 1].map((side) => picker(save, chosen, side))}</div>
        <div id="compare-results">${comparison(save, chosen)}</div></div>
    </section>`;
  },
  mount(root, { store }, params) {
    const chosen = chosenFrom(store.state, params);
    const pickers = [...root.querySelectorAll('[data-side]')];
    pickers.forEach((select) => select.addEventListener('change', () => {
      chosen[Number(select.dataset.side)] = select.value || null;
      pickers.forEach((other, side) => {
        for (const option of other.options) option.disabled = option.value !== '' && option.value === chosen[1 - side];
      });
      // The address follows the choice, without a new history entry, so Back still leaves the screen.
      if (chosen[0]) history.replaceState(null, '', `#/compare/${chosen.filter(Boolean).join('/')}`);
      render(root.querySelector('#compare-results'), comparison(store.state, chosen));
    }));
  },
};
