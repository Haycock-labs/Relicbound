/** Battle placeholder: shows what the companion will bring. There is no combat to play yet. */
import { abilityList, creatureArt } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { getCompanion } from '../systems/collection.js';
import { html } from '../utils/dom.js';

export const battleScreen = {
  title: 'Battle',
  nav: 'battle',
  scene: 'battle',
  render({ store }) {
    const { creature } = getCompanion(store.state);
    return html`<section class="page page--scene" data-element="${creature.element}">
      ${screenHeader({ title: 'Battle', intro: 'Where Relics test themselves under the arches.' })}
      <div class="scene-stage">${creatureArt(creature)}</div>
      <div class="page__side panel">
        <p class="notice">${icon('lock')}<span><strong>Battles are not playable yet.</strong> The ring is drawn and ${creature.name} is ready. Combat will come in a later version.</span></p>
        <h2>What ${creature.name} knows</h2>${abilityList(creature.abilities)}
      </div>
    </section>`;
  },
};
