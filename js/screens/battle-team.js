/** Team selection: who you are facing, and which of your creatures go in. */
import { creatureArt, elementTag, roleList } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { getCreature } from '../data/creatures.js';
import { getDistrict } from '../data/districts.js';
import { ELEMENTS } from '../data/elements.js';
import { getOpponent } from '../data/opponents.js';
import { getOwned, isDiscovered } from '../systems/collection.js';
import { FIELD_SIZE, TEAM_SIZE } from '../systems/battle/engine.js';
import { SKILLS } from '../systems/battle/opponent.js';
import { availableCreatures, currentTeam, isOnLoan } from '../systems/battle/roster.js';
import { html, onAction, render } from '../utils/dom.js';
import { startBattle } from './battle-fight.js';

const PLACES = ['Left', 'Middle', 'Right', 'Reserve', 'Reserve'];

const slots = (team) => html`${PLACES.map((place, index) => {
  const creature = getCreature(team[index]);
  return creature
    ? html`<li><button type="button" class="slot" data-action="toggle" data-id="${creature.id}" data-element="${creature.element}" aria-label="Take ${creature.name} out of the team">
      ${creatureArt(creature)}<span>${place}</span></button></li>`
    : html`<li><span class="slot slot--empty"><span>${place}</span></span></li>`;
})}`;

/** What the team has too much of or is missing, in a sentence. */
function teamAdvice(team) {
  if (!team.length) return 'Choose at least one Relic.';
  const creatures = team.map(getCreature);
  const roles = new Set(creatures.flatMap((creature) => creature.roles));
  const elements = new Set(creatures.map((creature) => creature.element));
  const missing = [];
  if (!roles.has('defender')) missing.push('nobody to stand in front');
  if (!roles.has('support')) missing.push('nobody to heal or shield');
  if (!roles.has('striker') && !roles.has('swift')) missing.push('nobody who hits fast or hard');
  if (team.length < FIELD_SIZE) return `Only ${team.length} of ${FIELD_SIZE} places on the field are filled.`;
  return missing.length ? `This team has ${missing.join(', and ')}.` : `A balanced team, with ${elements.size === 1 ? 'one element' : `${elements.size} elements`}.`;
}

const pick = (save, team) => (creature) => {
  const { attack, defence, speed } = creature.attributes;
  const chosen = team.includes(creature.id);
  const [owned] = getOwned(save, creature.id);
  return html`<li><button type="button" class="pick" id="pick-${creature.id}" data-action="toggle" data-id="${creature.id}" data-element="${creature.element}" aria-pressed="${String(chosen)}">
    ${creatureArt(creature, { lazy: true })}
    <span class="pick__text"><strong>${creature.name}</strong><small>${isOnLoan(save, creature.id) ? 'On loan' : `Level ${owned.level}`}, ${roleList(creature.roles).toLowerCase()}</small>${elementTag(creature.element)}</span>
    <span class="pick__stats"><span>${icon('attack')}<span class="sr-only">Attack</span>${attack}</span><span>${icon('defence')}<span class="sr-only">Defence</span>${defence}</span><span>${icon('speed')}<span class="sr-only">Speed</span>${speed}</span></span></button></li>`;
};

export const battleTeamScreen = {
  title: ({ opponent }) => getOpponent(opponent).name,
  nav: 'battle',
  scene: 'plain',
  render({ store }, { opponent: opponentId }) {
    const save = store.state;
    const opponent = getOpponent(opponentId);
    const team = currentTeam(save);
    return html`<section class="page page--split team">
      ${screenHeader({ title: opponent.name, intro: `${opponent.role}, ${getDistrict(opponent.district).name}. ${SKILLS[opponent.skill].name}.`, back: { path: 'battle', label: 'Battle' } })}
      <div class="page__side">
        <blockquote class="rumour"><p>${opponent.greeting}</p></blockquote>
        <h2>Their team</h2>
        <ul class="slots">${opponent.team.map((id, index) => {
          const creature = getCreature(id);
          const known = isDiscovered(save, id);
          return html`<li><span class="slot" data-element="${creature.element}">${creatureArt(creature, { silhouette: !known })}${known ? html`<span>${creature.name}</span>` : html`${icon(creature.element, 'slot__element')}<span class="sr-only">${ELEMENTS[creature.element].name}</span>`}${index >= FIELD_SIZE ? html`<span class="sr-only">In reserve</span>` : ''}</span></li>`;
        })}</ul>
        <h2>Your team</h2>
        <ul class="slots" id="slots">${slots(team)}</ul>
        <p class="hint" id="advice" aria-live="polite">${teamAdvice(team)}</p>
      </div>
      <div class="page__side">
        <h2>Choose up to ${TEAM_SIZE}</h2>
        <p class="hint">The first ${FIELD_SIZE} start on the field and the rest wait in reserve. The Society lends you any Relic you have met.</p>
        <ul class="picks">${availableCreatures(save).map(pick(save, team))}</ul>
      </div>
      <div class="team__bar"><button type="button" class="button button--primary button--large" data-action="start">${icon('battle')}Start the battle</button></div>
    </section>`;
  },
  mount(root, { store, router }, { opponent }) {
    let team = currentTeam(store.state);
    const section = root.querySelector('.team');
    const start = section.querySelector('[data-action="start"]');
    onAction(section, {
      toggle({ dataset: { id } }) {
        const advice = section.querySelector('#advice');
        if (!team.includes(id) && team.length >= TEAM_SIZE) { advice.textContent = `Your team is full. Take someone out first.`; return; }
        team = team.includes(id) ? team.filter((other) => other !== id) : [...team, id];
        render(section.querySelector('#slots'), slots(team));
        advice.textContent = teamAdvice(team);
        for (const button of section.querySelectorAll('.pick')) button.setAttribute('aria-pressed', String(team.includes(button.dataset.id)));
        start.setAttribute('aria-disabled', String(!team.length));
      },
      start() {
        if (!team.length) return;
        store.update((save) => { save.battles.team = [...team]; });
        startBattle(opponent, team);
        router.go('battle/fight');
      },
    });
  },
};
