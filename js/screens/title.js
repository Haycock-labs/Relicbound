/** Main menu. */
import { APP_VERSION } from '../config.js';
import { collectionSummary, getCompanion } from '../systems/collection.js';
import { assetUrl, html } from '../utils/dom.js';

export const titleScreen = {
  title: 'Main menu',
  scene: 'city',
  render({ store }) {
    const save = store.state;
    const companion = getCompanion(save);
    const { discovered, total } = collectionSummary(save);
    return html`<section class="title-screen">
      <div class="title-screen__brand">
        <img src="${assetUrl('assets/ui/emblem.svg')}" alt="" width="104" height="115">
        <h1 class="wordmark">Relicbound</h1>
        <p>Discover what lies beyond the Veil.</p>
      </div>
      <div class="title-screen__menu">
        ${save.starter ? html`
          <a class="button button--primary button--large" href="#/home">Continue</a>
          <p class="title-screen__save">${save.profile.name || 'Recruit'} and ${companion.creature.name}, ${discovered} of ${total} discovered</p>`
        : html`<a class="button button--primary button--large" href="#/starter">Begin</a>`}
        <div class="title-screen__links">
          ${save.starter ? html`<a class="button button--ghost" href="#/profile">Profile</a>` : ''}
          <a class="button button--ghost" href="#/settings">Settings</a>
        </div>
        <p class="title-screen__version">Version ${APP_VERSION}, early build</p>
      </div>
    </section>`;
  },
};
