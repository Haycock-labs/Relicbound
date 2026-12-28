/** Small cards for the battle table and hand. Tapping through to the full card uses the painted frame. */
import { getCharm } from '../data/charms.js';
import { getCreature } from '../data/creatures.js';
import { attackPower } from '../systems/battle-rules.js';
import { basicOf, costOf } from '../systems/battle/engine.js';
import { assetUrl, html } from '../utils/dom.js';
import { creatureArt } from './creature-parts.js';
import { icon } from './icons.js';

export const STATUS_ICONS = { burning: 'ember', dazzled: 'lumen', rooted: 'verdant', silenced: 'lock', slowed: 'evening' };
export const cardName = (card) => (card.kind === 'charm' ? getCharm(card.id) : getCreature(card.id)).name;
export const cardElement = (card) => (card.kind === 'charm' ? getCharm(card.id) : getCreature(card.id)).element;

const picture = (creature) => (creature.artwork.scene
  ? html`<img class="mini__scene" src="${assetUrl(creature.artwork.scene)}" alt="" width="618" height="578" draggable="false" decoding="async">`
  : creatureArt(creature, { className: 'mini__figure' }));

/** The unchanging part of a card. Numbers that change on the table are filled in by the screen. */
export const miniCard = (card) => {
  if (card.kind === 'charm') {
    const charm = getCharm(card.id);
    return html`<span class="mini__cost">${charm.cost}</span><span class="mini__charm">${icon(charm.element)}</span><span class="mini__name">${charm.name}</span>`;
  }
  const creature = getCreature(card.id);
  return html`<span class="mini__cost">${costOf(card)}</span>${picture(creature)}<span class="mini__name">${creature.name}</span>
    <span class="mini__hit">${icon('attack')}${attackPower(basicOf(card))}</span><span class="mini__health">${icon('health')}<b>${creature.attributes.health}</b></span>
    <span class="mini__marks"></span>`;
};
