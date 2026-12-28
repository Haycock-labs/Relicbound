/** Home dashboard: the companion on a rooftop, tonight's visit and where to go next. */
import { creatureArt, progressLine } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { showToast } from '../components/toast.js';
import { MAX_BOND } from '../save/schema.js';
import { cardLevel } from '../systems/card-levels.js';
import { collectionSummary, getCompanion } from '../systems/collection.js';
import { bondRank, canShareEvening, EVENING_BOND, EVENING_XP, societyRank, shareEvening } from '../systems/progression.js';
import { html, onAction } from '../utils/dom.js';

let lineIndex = 0;

export const homeScreen = {
  title: 'Home',
  nav: 'home',
  scene: 'plain',
  render({ store }) {
    const save = store.state;
    const { creature, owned } = getCompanion(save);
    const society = societyRank(save.progression.xp);
    const summary = collectionSummary(save);
    const available = canShareEvening(save);
    return html`<section class="home" data-element="${creature.element}">
      <header class="home__header">
        <a class="player-chip" href="#/profile"><span class="player-chip__level">${society.rank}</span>
          <span><strong>${save.profile.name || 'Recruit'}</strong><small>Society rank ${society.rank}</small></span></a>
        <a class="icon-button" href="#/settings" aria-label="Settings">${icon('settings')}</a>
      </header>
      <div class="home__scene">
        <button type="button" class="home__companion" data-action="greet" aria-label="Greet ${creature.name}">
          ${creatureArt(creature, { className: 'art--float' })}</button>
        <p class="home__speech" id="speech" aria-live="polite">${creature.personality.lines[lineIndex % creature.personality.lines.length]}</p>
      </div>
      <div class="home__panel">
        <div class="home__name"><h1 class="creature-name">${creature.name}</h1><p>Level ${cardLevel(save, creature.id)}</p></div>
        ${progressLine('Bond', bondRank(owned.bond), owned.bond, MAX_BOND)}
        <button type="button" id="evening" class="button button--primary button--large" data-action="evening" ${available ? '' : html`aria-disabled="true"`}>
          ${icon('evening')}${available ? 'Share the evening' : 'Evening shared. Back tomorrow'}</button>
        <div class="stops">
          <a class="stop" href="#/collection"><span class="stop__node" aria-hidden="true"></span>
            <span><strong>Collection</strong><small>${summary.discovered} of ${summary.total} discovered, ${summary.owned} bonded</small></span>${icon('next')}</a>
          <a class="stop" href="#/explore"><span class="stop__node" aria-hidden="true"></span>
            <span><strong>Bellwether City</strong><small>Six districts and the rumours in them</small></span>${icon('next')}</a>
          <a class="stop" href="#/sanctuary"><span class="stop__node" aria-hidden="true"></span>
            <span><strong>Sanctuary</strong><small>Where your companions rest</small></span>${icon('next')}</a>
        </div>
      </div>
    </section>`;
  },
  mount(root, { store, refresh }) {
    onAction(root.querySelector('.home'), {
      greet(button) {
        const { lines } = getCompanion(store.state).creature.personality;
        lineIndex += 1;
        root.querySelector('#speech').textContent = lines[lineIndex % lines.length];
        button.classList.remove('is-greeted');
        void button.offsetWidth; // restarts the animation
        button.classList.add('is-greeted');
      },
      evening() {
        const rankBefore = societyRank(store.state.progression.xp).rank;
        let shared = false;
        store.update((save) => { shared = shareEvening(save); return shared; });
        if (!shared) return;
        const rank = societyRank(store.state.progression.xp).rank;
        refresh();
        showToast(rank > rankBefore ? `The Society has raised you to rank ${rank}.` : `Bond +${EVENING_BOND}, Society experience +${EVENING_XP}.`);
      },
    });
  },
};
