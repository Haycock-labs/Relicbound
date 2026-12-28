/** Deck building: who you are facing, and the eight Relics that go in your deck. */
import { framedCard } from '../components/creature-card.js';
import { roleList } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { CHARMS } from '../data/charms.js';
import { getCreature } from '../data/creatures.js';
import { getDistrict } from '../data/districts.js';
import { ELEMENTS } from '../data/elements.js';
import { getOpponent } from '../data/opponents.js';
import { creatureCost } from '../systems/battle/engine.js';
import { SKILLS } from '../systems/battle/opponent.js';
import { availableCreatures, COPIES, currentDeck, DECK_CREATURES, isOnLoan } from '../systems/battle/roster.js';
import { cardLevel, cardLook } from '../systems/card-levels.js';
import { html, onAction, render } from '../utils/dom.js';
import { startBattle } from './battle-fight.js';

const COSTS = [1, 2, 3, 4, 5, 6];

/** How many of the chosen creatures cost each amount, so a slow deck is easy to spot. */
const curve = (deck) => {
  const counts = COSTS.map((cost) => deck.filter((id) => creatureCost(getCreature(id)) === cost).length);
  return html`${COSTS.map((cost, index) => html`<li style="--share:${counts[index]}"><span class="curve__bar"></span><span>${icon('volt')}${cost}</span><b><span class="sr-only">Relics: </span>${counts[index]}</b></li>`)}`;
};

function advice(deck) {
  const left = DECK_CREATURES - deck.length;
  if (left > 0) return `Choose ${left} more.`;
  const cheap = deck.filter((id) => creatureCost(getCreature(id)) <= 3).length;
  if (cheap < 3) return 'Ready, but slow to start. Cheaper Relics help in the first turns.';
  if (cheap === DECK_CREATURES) return 'Ready, and quick. It may run out of strength in a long battle.';
  return 'Ready to play.';
}

const pick = (save, deck) => (creature) => {
  return html`<li><button type="button" class="pick" data-action="toggle" data-id="${creature.id}" data-element="${creature.element}" aria-pressed="${String(deck.includes(creature.id))}"
    aria-label="${creature.name}, ${ELEMENTS[creature.element].name}, ${roleList(creature.roles).toLowerCase()}, costs ${creatureCost(creature)}">
    ${framedCard({ creature, level: cardLevel(save, creature.id), look: cardLook(save, creature.id), lazy: true })}
    <span class="pick__cost" aria-hidden="true">${creatureCost(creature)}</span><span class="pick__tick" aria-hidden="true">${icon('star')}</span>
    <span class="pick__note" aria-hidden="true">${isOnLoan(save, creature.id) ? 'On loan' : 'Yours'}</span></button></li>`;
};

export const battleDeckScreen = {
  title: ({ opponent }) => getOpponent(opponent).name,
  nav: 'battle',
  scene: 'plain',
  render({ store }, { opponent: opponentId }) {
    const save = store.state;
    const opponent = getOpponent(opponentId);
    const deck = currentDeck(save);
    return html`<section class="page deck">
      ${screenHeader({ title: opponent.name, intro: `${opponent.role}, ${getDistrict(opponent.district).name}. ${SKILLS[opponent.skill].name}.`, back: { path: 'battle', label: 'Battle' } })}
      <p class="deck__greeting">“${opponent.greeting}”</p>
      <div class="deck__summary">
        <div><h2>Your deck</h2><p class="hint">Eight Relics, ${COPIES} copies of each, and one of all ${CHARMS.length} charms.</p></div>
        <ol class="curve" id="curve" aria-label="Relics by cost">${curve(deck)}</ol></div>
      <ul class="picks">${availableCreatures(save).map(pick(save, deck))}</ul>
      <p class="hint">The Society lends you every Common, and any Relic you have met.</p>
      <div class="deck__bar"><p id="advice" aria-live="polite">${advice(deck)}</p>
        <button type="button" class="button button--primary" data-action="start">${icon('battle')}Start the battle</button></div>
    </section>`;
  },
  mount(root, { store, router }, { opponent }) {
    let deck = currentDeck(store.state);
    const section = root.querySelector('.deck');
    const start = section.querySelector('[data-action="start"]');
    onAction(section, {
      toggle(button) {
        const { id } = button.dataset;
        const note = section.querySelector('#advice');
        if (!deck.includes(id) && deck.length >= DECK_CREATURES) { note.textContent = 'Your deck is full. Take one out first.'; return; }
        deck = deck.includes(id) ? deck.filter((other) => other !== id) : [...deck, id];
        button.setAttribute('aria-pressed', String(deck.includes(id)));
        render(section.querySelector('#curve'), curve(deck));
        note.textContent = advice(deck);
        start.setAttribute('aria-disabled', String(deck.length < DECK_CREATURES));
      },
      start() {
        if (deck.length < DECK_CREATURES) return;
        store.update((save) => { save.battles.deck = [...deck]; });
        startBattle(opponent, deck);
        router.go('battle/fight');
      },
    });
  },
};
