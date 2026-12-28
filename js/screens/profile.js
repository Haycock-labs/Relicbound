/** Player profile placeholder: local only until accounts exist. */
import { creatureArt, progressLine } from '../components/creature-parts.js';
import { icon } from '../components/icons.js';
import { screenHeader } from '../components/screen-header.js';
import { showToast } from '../components/toast.js';
import { MAX_NAME_LENGTH } from '../save/schema.js';
import { collectionSummary, getCompanion } from '../systems/collection.js';
import { societyRank } from '../systems/progression.js';
import { html } from '../utils/dom.js';
import { formatDate } from '../utils/formatting.js';
import { cleanText } from '../utils/validation.js';

export const profileScreen = {
  title: 'Profile',
  nav: 'profile',
  scene: 'plain',
  render({ store }) {
    const save = store.state;
    const { creature } = getCompanion(save);
    const society = societyRank(save.progression.xp);
    const summary = collectionSummary(save);
    return html`<section class="page page--narrow" data-element="${creature.element}">
      ${screenHeader({ title: save.profile.name || 'Recruit', intro: `With the Relicbound Society since ${formatDate(save.starter.chosenAt)}`, trailing: html`<a class="icon-button" href="#/settings" aria-label="Settings">${icon('settings')}</a>` })}
      <div class="profile-card">${creatureArt(creature)}<div><p>First bond</p><h2 class="creature-name">${creature.name}</h2></div></div>
      ${progressLine(`Society rank ${society.rank}`, `${society.current} of ${society.needed} experience`, society.current, society.needed)}
      <dl class="tally">
        <div><dt>Discovered</dt><dd>${summary.discovered}</dd></div>
        <div><dt>Bonded</dt><dd>${summary.owned}</dd></div>
        <div><dt>Evenings shared</dt><dd>${save.progression.eveningsShared}</dd></div></dl>
      <form class="name-form" id="name-form"><label class="field"><span>Your name</span>
        <input name="name" type="text" maxlength="${MAX_NAME_LENGTH}" value="${save.profile.name}" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done"></label>
        <button class="button button--secondary">Save name</button></form>
      <p class="hint">This profile lives on this device. There are no online accounts yet.</p>
    </section>`;
  },
  mount(root, { store, refresh }) {
    root.querySelector('#name-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const name = cleanText(new FormData(event.target).get('name'), MAX_NAME_LENGTH);
      document.activeElement?.blur();
      const saved = await store.update((save) => { save.profile.name = name; });
      refresh();
      if (saved) showToast('Name saved.');
    });
  },
};
