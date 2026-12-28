/** Small pieces shared by every place a creature is shown. */
import { ABILITY_SLOTS, getAbility, TARGETS } from '../data/abilities.js';
import { ATTRIBUTES, ELEMENTS, MAX_RARITY_RANK, RARITIES, ROLES } from '../data/elements.js';
import { GAP_PER_DAMAGE, MAX_HEALTH, MIN_DAMAGE } from '../systems/battle-rules.js';
import { clampPercent } from '../utils/formatting.js';
import { assetUrl, html } from '../utils/dom.js';
import { icon } from './icons.js';

/** `silhouette` hides the artwork and its description for creatures not yet discovered. */
export const creatureArt = (creature, { silhouette = false, lazy = false, className = '' } = {}) => html`
  <img class="art ${silhouette ? 'art--unknown' : ''} ${className}" src="${assetUrl(creature.artwork.card)}"
    alt="${silhouette ? 'An unidentified creature in shadow' : creature.artwork.alt}"
    width="720" height="720" draggable="false" decoding="async" loading="${lazy ? 'lazy' : 'eager'}">`;

/** Rarity as a line of stops: the count of lit stops carries the meaning, not only the colour. */
export const rarityLine = (rarityId) => {
  const rarity = RARITIES[rarityId];
  return html`<span class="rarity" data-rarity="${rarity.id}">
    <span class="rarity__line" aria-hidden="true">${Array.from({ length: MAX_RARITY_RANK }, (_, i) =>
      html`<i class="${i < rarity.rank ? 'is-lit' : ''}"></i>`)}</span>
    <span class="rarity__name">${rarity.name}</span></span>`;
};

export const elementTag = (elementId) =>
  html`<span class="element-tag">${icon(elementId)}${ELEMENTS[elementId].name}</span>`;

export const roleList = (roles) => roles.map((role) => ROLES[role]).join(' and ');

export const attributeList = (attributes) => html`
  <dl class="attributes">${ATTRIBUTES.map(({ id, name, max }) => html`
    <div class="attribute"><dt>${name}</dt><dd>${attributes[id]}</dd>
      <span class="attribute__track" aria-hidden="true"><span style="--value:${clampPercent(attributes[id], max)}%"></span></span>
    </div>`)}</dl>`;

const EFFECT_WORDS = {
  damage: { iconName: 'attack', label: 'Power' }, heal: { iconName: 'health', label: 'Heals' }, shield: { iconName: 'defence', label: 'Shields' },
};
/** What a move does in numbers: the health it takes, gives back or protects. */
export const moveEffects = (ability) => ability.effects.filter(({ type }) => EFFECT_WORDS[type])
  .map(({ type, power }) => ({ ...EFFECT_WORDS[type], power }));

export const moveFacts = (ability) => html`${moveEffects(ability).map(({ label, power }) => html`<span class="ability__power">${label} ${power}</span>`)}
  <span>${TARGETS[ability.target]}</span>${ability.energy ? html`<span>${ability.energy} energy</span>` : ''}`;

/** The damage rule in words. The numbers come from the rule itself. */
export const damageRule = () => html`<p class="hint">Every Relic has ${MAX_HEALTH} health. An attack takes its power from the target's health,
  with 1 more for every ${GAP_PER_DAMAGE} points the attacker's attack is above the target's defence, and 1 less for every ${GAP_PER_DAMAGE} below. A hit always takes at least ${MIN_DAMAGE}. Passives have no effect in battles yet.</p>`;

export const abilityList = (abilityIds) => html`
  <ul class="abilities">${abilityIds.map(getAbility).map((ability) => html`
    <li class="ability" data-element="${ability.element}">
      <span class="ability__icon">${icon(ability.element)}</span>
      <div><h4>${ability.name}</h4><p>${ability.description}</p></div>
      <p class="ability__facts"><span>${ABILITY_SLOTS[ability.slot]}</span>${ability.slot === 'passive' ? html`<span>No effect yet</span>`
        : moveFacts(ability)}</p>
    </li>`)}</ul>`;

export const personalityBlock = ({ temperament, traits }) => html`
  <p class="personality"><strong>${temperament}.</strong> ${traits.join(', ')}.</p>`;

/** A labelled line with a marker at the current value. Used for level and bond. */
export const progressLine = (label, detail, value, max) => html`
  <div class="progress"><p><span>${label}</span><span>${detail}</span></p>
    <span class="progress__track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}">
      <span style="--value:${clampPercent(value, max)}%"></span></span></div>`;
