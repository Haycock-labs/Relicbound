/** Explore placeholder: a readable city map. Expeditions are not built yet, and the screen says so. */
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { CREATURES } from '../data/creatures.js';
import { DISTRICTS, getDistrict } from '../data/districts.js';
import { isDiscovered } from '../systems/collection.js';
import { html, onAction, raw, render } from '../utils/dom.js';

let selectedId = 'glasswick';

const FRACTURE_LINES = raw(`<svg class="city-map__lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
  <path class="city-map__street" d="M0 38H100M0 86H100M34 0V100M68 0V100M0 58L58 0M44 100L100 46"/>
  <path class="city-map__river" d="M-2 90C18 82 22 96 42 90S72 98 102 86"/>
  <path class="city-map__jade" d="M-2 34L16 24L28 14H50V48L70 68H102"/>
  <path class="city-map__blue" d="M-2 72H26L50 48L66 32H102"/></svg>`);

function districtPanel(save, id) {
  const district = getDistrict(id);
  const residents = CREATURES.filter((creature) => creature.habitat === id);
  return html`<h2>${district.name}</h2><p class="lead">${district.description}</p>
    <h3>Rumours</h3><ul class="rumours">${residents.map((creature) => html`<li data-element="${creature.element}">${icon(creature.element)}
      <span>${creature.rumour}${isDiscovered(save, creature.id) ? html` <a href="#/collection/${creature.id}">${creature.name}</a>` : ''}</span></li>`)}</ul>`;
}

export const exploreScreen = {
  title: 'Explore',
  nav: 'explore',
  scene: 'plain',
  render({ store }) {
    return html`<section class="page page--split">
      ${screenHeader({ title: 'Explore', intro: 'Two cracks in the Veil run under Bellwether City. Relics come through near them.' })}
      <div class="city-map">${FRACTURE_LINES}${DISTRICTS.map((district) => html`
        <button type="button" class="city-map__stop" data-action="district" data-id="${district.id}" data-line="${district.line}"
          style="left:${district.position.x}%;top:${district.position.y}%" aria-pressed="${String(district.id === selectedId)}">
          <span class="city-map__node" aria-hidden="true"></span><span>${district.name}</span></button>`)}</div>
      <div class="page__side">
        <div class="district" id="district" aria-live="polite">${districtPanel(store.state, selectedId)}</div>
        <p class="notice">${icon('lock')}<span><strong>Expeditions are not open yet.</strong> For now you can read the map. Travelling and meeting Relics will come in a later version.</span></p>
      </div>
    </section>`;
  },
  mount(root, { store }) {
    onAction(root.querySelector('.city-map'), {
      district(button) {
        selectedId = button.dataset.id;
        for (const stop of root.querySelectorAll('.city-map__stop')) stop.setAttribute('aria-pressed', String(stop === button));
        render(root.querySelector('#district'), districtPanel(store.state, selectedId));
      },
    });
  },
};
