import { html } from '../utils/dom.js';
import { icon } from './icons.js';

/** Standard screen heading, with an optional back link and trailing content. */
export const screenHeader = ({ title, intro = '', back = null, trailing = '' }) => html`
  <header class="screen-header">
    ${back ? html`<a class="icon-button" href="#/${back.path}" aria-label="Back to ${back.label}">${icon('back')}</a>` : ''}
    <div class="screen-header__text"><h1>${title}</h1>${intro ? html`<p>${intro}</p>` : ''}</div>
    ${trailing}
  </header>`;
