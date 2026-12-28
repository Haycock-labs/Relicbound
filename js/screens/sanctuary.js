/** Sanctuary placeholder: lists the player's companions in their garden. */
import { creatureArt, progressLine } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { getCreature } from '../data/creatures.js';
import { MAX_BOND } from '../save/schema.js';
import { getCompanion } from '../systems/collection.js';
import { bondRank } from '../systems/progression.js';
import { html } from '../utils/dom.js';

export const sanctuaryScreen = {
  title: 'Sanctuary',
  nav: 'sanctuary',
  scene: 'sanctuary',
  render({ store }) {
    const save = store.state;
    const { creature } = getCompanion(save);
    return html`<section class="page page--scene" data-element="${creature.element}">
      ${screenHeader({ title: 'Sanctuary', intro: 'A roof garden that belongs to you and yours.' })}
      <div class="scene-stage">${creatureArt(creature, { className: 'art--float' })}</div>
      <div class="page__side panel">
        <h2>Resting here</h2>
        <ul class="residents">${save.collection.owned.map((entry) => {
          const resident = getCreature(entry.creatureId);
          return html`<li><a href="#/collection/${resident.id}" data-element="${resident.element}">${creatureArt(resident)}
            <span><strong>${resident.name}</strong>${progressLine('Bond', bondRank(entry.bond), entry.bond, MAX_BOND)}</span></a></li>`;
        })}</ul>
        <p class="notice">${icon('lock')}<span><strong>The garden cannot be changed yet.</strong> Planting, building and caring for creatures will come in a later version.</span></p>
      </div>
    </section>`;
  },
};
