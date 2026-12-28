/** Codex entry for one creature, for both discovered and undiscovered entries. */
import { framedCard } from '../components/creature-card.js';
import { abilityList, attributeList, creatureArt, damageRule, elementTag, personalityBlock, progressLine, rarityLine, roleList } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { CREATURES, getCreature, getEvolutionLine } from '../data/creatures.js';
import { getDistrict } from '../data/districts.js';
import { CATEGORIES, ELEMENTS } from '../data/elements.js';
import { MAX_BOND } from '../save/schema.js';
import { getOwned, isFavourite, isRevealed, toggleFavourite } from '../systems/collection.js';
import { bondRank } from '../systems/progression.js';
import { html, onAction } from '../utils/dom.js';
import { formatDate, formatNumber } from '../utils/formatting.js';

const evolutionSection = (creature, isKnown) => {
  const line = getEvolutionLine(creature.id);
  if (line.length < 2) return html`<h2>Evolution</h2><p>${creature.name} has no known evolution.</p>`;
  return html`<h2>Evolution</h2><ol class="evolution">${line.map((form) => {
    const known = isKnown(form.id);
    const from = form.evolution.from && getCreature(form.evolution.from);
    return html`<li><a href="#/collection/${form.id}" data-element="${form.element}" ${form.id === creature.id ? html`aria-current="true"` : ''}>
      ${creatureArt(form, { silhouette: !known })}<strong>${known ? form.name : 'Undiscovered'}</strong>
      <small>${from ? `From level ${from.evolution.to.level}` : 'First form'}</small></a></li>`;
  })}</ol>`;
};

const knownDetails = (creature, save, isKnown) => {
  const owned = getOwned(save, creature.id);
  return html`<h1 class="creature-name">${creature.name}</h1><p class="epithet">${creature.epithet}</p>
    <div class="facts">${elementTag(creature.element)}${rarityLine(creature.rarity)}<span>${roleList(creature.roles)}</span><span>${CATEGORIES[creature.category].name}</span></div>
    <div class="button-row detail__actions">
      <button type="button" class="button button--secondary favourite" data-action="favourite" aria-pressed="${String(isFavourite(save, creature.id))}">${icon('star')}Favourite</button>
      <a class="button button--secondary" href="#/compare/${creature.id}">${icon('compare')}Compare</a></div>
    <p class="lead">${creature.description}</p>
    ${owned.map((entry) => html`<div class="bond-panel"><p>${icon('bond')}Bonded with you since ${formatDate(entry.obtainedAt)}, level ${entry.level}</p>
      ${progressLine('Bond', bondRank(entry.bond), entry.bond, MAX_BOND)}</div>`)}
    <h2>Attributes</h2>${attributeList(creature.attributes)}
    <h2>Attacks and abilities</h2>${abilityList(creature.abilities)}${damageRule()}
    <h2>Personality</h2>${personalityBlock(creature.personality)}
    <h2>Found in</h2><p>${getDistrict(creature.habitat).name}</p>
    ${evolutionSection(creature, isKnown)}`;
};

const unknownDetails = (creature) => html`<h1 class="creature-name">Undiscovered</h1>
  <div class="facts">${elementTag(creature.element)}</div>
  <blockquote class="rumour"><p>${creature.rumour}</p></blockquote>
  <p>The Society has no record of this Relic yet. All you know is that its element is ${ELEMENTS[creature.element].name}, and that people in ${getDistrict(creature.habitat).name} talk about it.</p>`;

export const creatureScreen = {
  title: ({ id }, { store }) => {
    const creature = getCreature(id);
    return isRevealed(store.state, id) ? creature.name : `Entry ${formatNumber(creature.number)}`;
  },
  nav: 'collection',
  scene: 'plain',
  render({ store }, { id }) {
    const save = store.state;
    const creature = getCreature(id);
    const isKnown = (creatureId) => isRevealed(save, creatureId);
    const known = isKnown(id);
    const index = CREATURES.indexOf(creature);
    const sibling = (offset, label, name) => {
      const other = CREATURES[index + offset];
      return other ? html`<a class="icon-button" href="#/collection/${other.id}" aria-label="${label}, entry ${other.number}">${icon(name)}</a>`
        : html`<span class="icon-button" aria-hidden="true" data-disabled>${icon(name)}</span>`;
    };
    return html`<article class="detail" data-element="${creature.element}" data-rarity="${creature.rarity}">
      <header class="detail__bar"><a class="detail__back" href="#/collection">${icon('back')}Collection</a>
        <span class="detail__pager">${sibling(-1, 'Previous', 'back')}<span>${formatNumber(creature.number)}</span>${sibling(1, 'Next', 'next')}</span></header>
      <div class="detail__stage ${known ? 'detail__stage--card' : ''}"><span class="detail__glyph" aria-hidden="true">${icon(creature.element)}</span>
        ${known ? framedCard({ creature, level: getOwned(save, id)[0]?.level }) : creatureArt(creature, { silhouette: true, className: 'art--float' })}</div>
      <div class="detail__body">${known ? knownDetails(creature, save, isKnown) : unknownDetails(creature)}</div>
    </article>`;
  },
  mount(root, { store }, { id }) {
    onAction(root.querySelector('.detail'), {
      favourite(button) {
        store.update((save) => toggleFavourite(save, id));
        button.setAttribute('aria-pressed', String(isFavourite(store.state, id)));
      },
    });
  },
};
