/** Battle lobby: the opponents, in order, with the next one open. */
import { creatureArt } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { getCreature } from '../data/creatures.js';
import { getDistrict } from '../data/districts.js';
import { OPPONENTS } from '../data/opponents.js';
import { SKILLS } from '../systems/battle/opponent.js';
import { currentDeck, isBeaten, isOpen } from '../systems/battle/roster.js';
import { html } from '../utils/dom.js';
import { currentBattle } from './battle-fight.js';

const opponentRow = (save) => (opponent) => {
  const open = isOpen(save, opponent.id);
  const beaten = isBeaten(save, opponent.id);
  const state = beaten ? 'Beaten' : open ? 'Ready' : 'Locked';
  const content = html`<span class="rival__node" aria-hidden="true">${icon(beaten ? 'star' : open ? 'battle' : 'lock')}</span>
    <span><strong>${opponent.name}</strong><small>${opponent.role}, ${getDistrict(opponent.district).name}</small></span>
    <span class="rival__state">${state}<small>${SKILLS[opponent.skill].name}</small></span>`;
  return html`<li class="rival" data-state="${state.toLowerCase()}">${open
    ? html`<a href="#/battle/${opponent.id}">${content}</a>` : html`<div>${content}</div>`}</li>`;
};

export const battleScreen = {
  title: 'Battle',
  nav: 'battle',
  scene: 'battle',
  render({ store }) {
    const save = store.state;
    const going = currentBattle();
    return html`<section class="page page--scene">
      ${screenHeader({ title: 'Battle', intro: 'Beat an opponent to meet the next one.' })}
      <div class="lobby__team" aria-hidden="true">${currentDeck(save).slice(0, 3).map((id) => creatureArt(getCreature(id)))}</div>
      <div class="page__side panel">
        ${going ? html`<a class="button button--primary button--large" href="#/battle/fight">${icon('battle')}Return to ${going.name}</a>` : ''}
        <ol class="rivals">${OPPONENTS.map(opponentRow(save))}</ol>
        <p class="hint">${save.battles.fought ? `${save.battles.won} won of ${save.battles.fought} fought. ` : ''}Every Relic that comes to the table is added to your Codex, win or lose.</p>
      </div>
    </section>`;
  },
};
