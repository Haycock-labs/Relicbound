/** Collectible cards on the painted frame. In a narrow space, such as the collection grid, css/codex.css switches them to a compact layout. */
import { getAbility } from '../data/abilities.js';
import { ATTRIBUTES, ELEMENTS, RARITIES } from '../data/elements.js';
import { formatNumber } from '../utils/formatting.js';
import { assetUrl, html } from '../utils/dom.js';
import { attackPower } from '../systems/battle-rules.js';
import { creatureArt, moveEffects } from './creature-parts.js';
import { icon } from './icons.js';

const attributesNamed = (...ids) => ids.map((id) => ATTRIBUTES.find((attribute) => attribute.id === id));

/** The four sockets around the text on the frame, with attack and defence at the bottom. Their places are set in css/codex.css. */
const FRAME_ATTRIBUTES = attributesNamed('health', 'speed', 'attack', 'defence');

const frameMove = (ability) => html`<span class="relic-card__move"><span>${ability.name}</span>
  ${moveEffects(ability).map(({ iconName, power, label }) => html`<b>${icon(iconName)}<span class="sr-only">${label} </span>${power}</b>`)}</span>`;

const frame = () => html`<img class="relic-card__frame" src="${assetUrl('assets/cards/frames/relic-frame.webp')}" alt="" width="832" height="1248" draggable="false" decoding="async">`;

const elementSocket = (elementId) => html`<span class="relic-card__element">${icon(elementId)}<span class="sr-only">${ELEMENTS[elementId].name}</span></span>`;

/** What the card hits for with its free attack. The battle table shows the same number. */
const attackOf = (creature) => attackPower(getAbility(creature.abilities[0]));
const onSocket = (creature, id) => (id === 'attack' ? attackOf(creature) : creature.attributes[id]);

/** On a compact card these take the place of the moves: the two numbers to pick a card by. */
const keyNumbers = (creature) => html`<span class="relic-card__note" aria-hidden="true"><span>${icon('attack')}Attack <b>${attackOf(creature)}</b></span>
  <span>${icon('health')}HP <b>${creature.attributes.health}</b></span></span>`;

/**
 * The card for a discovered creature. Painted creatures fill the frame's window with their
 * scene. The rest stand on the frame's bare parchment until their artwork is painted.
 */
export const framedCard = ({ creature, level = null, look = 'classic', lazy = false }) => {
  const { scene, alt } = creature.artwork;
  return html`<div class="relic-card" data-element="${creature.element}" data-rarity="${creature.rarity}" data-look="${look}">
    ${frame()}<i class="relic-card__tint" aria-hidden="true"></i>
    ${scene ? html`<img class="relic-card__scene" src="${assetUrl(scene)}" alt="${alt}" width="618" height="578" draggable="false" decoding="async" loading="${lazy ? 'lazy' : 'eager'}">`
      : creatureArt(creature, { className: 'relic-card__figure', lazy })}
    <strong class="relic-card__name">${creature.name}</strong>
    <span class="relic-card__number">${formatNumber(creature.number)}</span>
    ${elementSocket(creature.element)}
    <span class="relic-card__rarity">${RARITIES[creature.rarity].name}</span>
    ${FRAME_ATTRIBUTES.map(({ id, name }) => html`<span class="relic-card__stat" data-stat="${id}">${icon(id)}<b><span class="sr-only">${id === 'attack' ? 'Attack' : name} </span>${onSocket(creature, id)}</b></span>`)}
    <span class="relic-card__text"><em>${creature.epithet}</em>${creature.abilities.map(getAbility).filter(({ slot }) => slot !== 'passive').map(frameMove)}</span>
    ${level ? html`<span class="relic-card__level">Level ${level}</span>` : ''}
    ${keyNumbers(creature)}<i class="relic-card__sheen" aria-hidden="true"></i>
  </div>`;
};

/** The same frame, darkened, for a creature the player has not found. It gives away only the outline, number and element. */
const unknownCard = (creature) => html`<div class="relic-card relic-card--unknown" data-element="${creature.element}">
    ${frame()}
    ${creatureArt(creature, { silhouette: true, lazy: true, className: 'relic-card__figure' })}
    <strong class="relic-card__name">Undiscovered</strong>
    ${elementSocket(creature.element)}
    <span class="relic-card__note"><span>${formatNumber(creature.number)}</span><span>${ELEMENTS[creature.element].name}</span></span>
  </div>`;

/** A card in the collection. */
export const creatureCard = ({ creature, discovered, level, look, favourite }) => html`
  <li><a class="card" href="#/collection/${creature.id}">
    ${discovered ? framedCard({ creature, level, look, lazy: true }) : unknownCard(creature)}
    ${favourite ? html`<span class="card__favourite">${icon('star')}<span class="sr-only">Favourite</span></span>` : ''}</a></li>`;
