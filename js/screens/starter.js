/** Starter selection: look at all three, then bond with one. */
import { abilityList, attributeList, creatureArt, elementTag, personalityBlock, roleList } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { openModal } from '../components/modal.js';
import { getCreature, STARTERS } from '../data/creatures.js';
import { MAX_NAME_LENGTH } from '../save/schema.js';
import { chooseStarter } from '../systems/collection.js';
import { requestPersistentStorage } from '../systems/pwa.js';
import { html, onAction, render } from '../utils/dom.js';
import { cleanText } from '../utils/validation.js';

const SWIPE_DISTANCE = 48;
let selectedId = STARTERS[0].id;

const panel = (creature) => html`
  <div class="starter__stage"><span class="starter__ring" aria-hidden="true"></span>${creatureArt(creature, { className: 'art--float' })}</div>
  <div class="starter__details">
    <div class="starter__heading"><h2 class="creature-name">${creature.name}</h2>${elementTag(creature.element)}</div>
    <p class="epithet">${creature.epithet}. ${roleList(creature.roles)}.</p>
    <p class="lead">${creature.description}</p>
    ${personalityBlock(creature.personality)}
    <h3>Attributes</h3>${attributeList(creature.attributes)}
    <h3>Attacks and abilities</h3>${abilityList(creature.abilities)}
  </div>`;

async function confirmChoice(creature) {
  const { value } = await openModal({
    title: `Bond with ${creature.name}?`,
    element: creature.element,
    body: html`${creatureArt(creature, { className: 'modal__art' })}
      <p>Your first companion stays with you, so this choice is kept. The other two go into your Codex, and you will be able to meet them again later in the game.</p>`,
    actions: [{ label: `Bond with ${creature.name}`, value: 'bond', variant: 'primary' }, { label: 'Keep looking', value: 'cancel' }],
  });
  return value === 'bond';
}

async function askName(creature) {
  const { data } = await openModal({
    title: `${creature.name} is bound to you`,
    element: creature.element,
    className: 'modal--bonded',
    dismissible: false,
    body: html`${creatureArt(creature, { className: 'modal__art' })}
      <label class="field"><span>What should it know you as?</span>
        <input name="name" type="text" maxlength="${MAX_NAME_LENGTH}" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Your name"></label>
      <p class="hint">You can leave this blank or change it later in your profile.</p>`,
    actions: [{ label: 'Enter Bellwether City', value: 'done', variant: 'primary' }],
  });
  return cleanText(data.get('name'), MAX_NAME_LENGTH);
}

export const starterScreen = {
  title: 'Choose your first bond',
  scene: 'plain',
  render() {
    return html`<section class="starter" data-element="${getCreature(selectedId).element}">
      <header class="starter__header">
        <a class="icon-button" href="#/title" aria-label="Back to main menu">${icon('back')}</a>
        <div><h1>Choose your first bond</h1><p>Three Relics have come through the Veil looking for you.</p></div>
      </header>
      <div class="starter__panel" id="starter-panel" role="tabpanel" tabindex="0" aria-label="Creature details">${panel(getCreature(selectedId))}</div>
      <div class="starter__bar">
        <div class="starter__picker" role="tablist" aria-label="Starter creatures">${STARTERS.map((creature) => html`
          <button type="button" class="starter__tab" role="tab" id="tab-${creature.id}" aria-controls="starter-panel" data-action="select"
            data-id="${creature.id}" data-element="${creature.element}" aria-selected="${String(creature.id === selectedId)}"
            tabindex="${creature.id === selectedId ? 0 : -1}">${creatureArt(creature)}<span>${creature.name}</span></button>`)}
        </div>
        <button type="button" class="button button--primary button--large" data-action="choose">Choose ${getCreature(selectedId).name}</button>
      </div>
    </section>`;
  },
  mount(root, { store, router }) {
    const section = root.querySelector('.starter');
    const panelRoot = root.querySelector('#starter-panel');
    const chooseButton = root.querySelector('[data-action="choose"]');
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    let busy = false;

    function select(id, { focus = false } = {}) {
      if (id === selectedId) return;
      selectedId = id;
      const creature = getCreature(id);
      section.dataset.element = creature.element;
      render(panelRoot, panel(creature));
      root.scrollTop = 0;
      chooseButton.textContent = `Choose ${creature.name}`;
      for (const tab of tabs) {
        const active = tab.dataset.id === id;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active && focus) tab.focus();
      }
    }
    const step = (offset, options) => {
      const index = STARTERS.findIndex((creature) => creature.id === selectedId);
      select(STARTERS[(index + offset + STARTERS.length) % STARTERS.length].id, options);
    };

    onAction(section, {
      select: (tab) => select(tab.dataset.id),
      async choose() {
        if (busy) return;
        busy = true;
        const creature = getCreature(selectedId);
        if (await confirmChoice(creature)) {
          // Saved straight away, so closing the game during the naming step loses nothing.
          store.update((save) => { chooseStarter(save, creature.id); });
          requestPersistentStorage();
          const name = await askName(creature);
          if (name) store.update((save) => { save.profile.name = name; });
          router.go('home', { replace: true });
        }
        busy = false;
      },
    });

    root.querySelector('[role="tablist"]').addEventListener('keydown', (event) => {
      const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (offset) { event.preventDefault(); step(offset, { focus: true }); }
    });

    let start = null;
    panelRoot.addEventListener('touchstart', ({ touches }) => {
      start = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    }, { passive: true });
    panelRoot.addEventListener('touchend', ({ changedTouches: [touch] }) => {
      if (!start) return;
      const dx = touch.clientX - start.x;
      if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > 2 * Math.abs(touch.clientY - start.y)) step(dx < 0 ? 1 : -1);
      start = null;
    }, { passive: true });
  },
};
