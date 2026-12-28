/** Collectible cards: the small one used in lists, and the full framed card for one creature. */
import { getAbility } from '../data/abilities.js';
import { ATTRIBUTES, ELEMENTS, RARITIES } from '../data/elements.js';
import { formatNumber } from '../utils/formatting.js';
import { assetUrl, html } from '../utils/dom.js';
import { creatureArt, elementTag, moveEffects, rarityLine } from './creature-parts.js';
import { icon } from './icons.js';

const attributesNamed = (...ids) => ids.map((id) => ATTRIBUTES.find((attribute) => attribute.id === id));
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

/** The four sockets around the text on the frame, with attack and defence at the bottom. Their places are set in css/codex.css. */
const FRAME_ATTRIBUTES = attributesNamed('health', 'speed', 'attack', 'defence');

const frameMove = (ability) => html`<span class="relic-card__move"><span>${ability.name}</span>
  ${moveEffects(ability).map(({ iconName, power, label }) => html`<b>${icon(iconName)}<span class="sr-only">${label} </span>${power}</b>`)}</span>`;

/**
 * The full card, for discovered creatures only. Painted creatures fill the frame's window with their
 * scene. The rest stand on the frame's bare parchment until their artwork is painted.
 */
export const framedCard = ({ creature, level = null }) => {
  const { scene, alt } = creature.artwork;
  return html`<div class="relic-card" data-element="${creature.element}" data-rarity="${creature.rarity}">
    <img class="relic-card__frame" src="${assetUrl('assets/cards/frames/relic-frame.webp')}" alt="" width="832" height="1248" draggable="false" decoding="async">
    ${scene ? html`<img class="relic-card__scene" src="${assetUrl(scene)}" alt="${alt}" width="618" height="578" draggable="false" decoding="async">`
      : creatureArt(creature, { className: 'relic-card__figure' })}
    <strong class="relic-card__name">${creature.name}</strong>
    <span class="relic-card__number">${formatNumber(creature.number)}</span>
    <span class="relic-card__element">${icon(creature.element)}<span class="sr-only">${ELEMENTS[creature.element].name}</span></span>
    <span class="relic-card__rarity">${RARITIES[creature.rarity].name}</span>
    ${FRAME_ATTRIBUTES.map(({ id, name }) => html`<span class="relic-card__stat" data-stat="${id}">${icon(id)}<b><span class="sr-only">${name} </span>${creature.attributes[id]}</b></span>`)}
    <span class="relic-card__text"><em>${creature.epithet}</em>${creature.abilities.map(getAbility).filter(({ slot }) => slot !== 'passive').map(frameMove)}</span>
    <span class="relic-card__level">${level ? `Level ${level}` : 'Not bonded'}</span>
  </div>`;
};
