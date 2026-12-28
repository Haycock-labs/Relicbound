/** Collectible card for one creature, discovered or not. Used wherever cards are listed. */
import { ATTRIBUTES } from '../data/elements.js';
import { formatNumber } from '../utils/formatting.js';
import { html } from '../utils/dom.js';
import { creatureArt, elementTag, rarityLine } from './creature-parts.js';
import { icon } from './icons.js';

const CARD_ATTRIBUTES = ATTRIBUTES.slice(0, 3);

/** `level` is the player's own copy, or null when the creature is not bonded. */
export const creatureCard = ({ creature, discovered, level, favourite }) => html`
  <li><a class="card ${discovered ? '' : 'card--unknown'}" href="#/collection/${creature.id}"
      data-element="${creature.element}" data-rarity="${creature.rarity}">
    <span class="card__top"><span class="card__number">${formatNumber(creature.number)}${favourite ? html`<span class="card__favourite">${icon('star')}<span class="sr-only">Favourite</span></span>` : ''}</span>
      ${level ? html`<span class="card__bonded">${icon('bond')}<span>Level ${level}</span></span>` : ''}</span>
    <span class="card__glyph" aria-hidden="true">${icon(creature.element)}</span>
    ${creatureArt(creature, { silhouette: !discovered, lazy: true })}
    <span class="card__foot">
      <strong class="card__name">${discovered ? creature.name : 'Undiscovered'}</strong>
      ${elementTag(creature.element)}
      ${discovered ? html`${rarityLine(creature.rarity)}
        <span class="card__stats">${CARD_ATTRIBUTES.map(({ id, name }) => html`<span><b>${creature.attributes[id]}</b>${name}</span>`)}</span>` : ''}
    </span></a></li>`;
