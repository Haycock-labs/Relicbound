/** Dialogs built on the native <dialog>, which handles focus and the Escape key for us. */
import { html, render } from '../utils/dom.js';

/**
 * @param {object} options
 * @param {string} options.title
 * @param {*} options.body            `html` content
 * @param {{label: string, value: string, variant?: string}[]} options.actions
 * @param {boolean} [options.dismissible]  whether Escape and tapping outside close it
 * @returns {Promise<{value: string|null, data: FormData}>} value is null when dismissed
 */
export function openModal({ title, body = '', actions, className = '', dismissible = true, element = null }) {
  const dialog = document.createElement('dialog');
  dialog.className = `modal ${className}`;
  dialog.setAttribute('aria-labelledby', 'modal-title');
  if (element) dialog.dataset.element = element;
  render(dialog, html`<form method="dialog" class="modal__panel">
    <h2 id="modal-title" tabindex="-1" autofocus>${title}</h2>
    <div class="modal__body">${body}</div>
    <div class="modal__actions">${actions.map(({ label, value, variant = 'secondary' }) =>
      html`<button class="button button--${variant}" value="${value}">${label}</button>`)}</div>
  </form>`);
  document.body.append(dialog);
  const form = dialog.querySelector('form');

  return new Promise((resolve) => {
    let choice = null;
    // Handled here instead of by the browser, which keeps the form-action policy strict.
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      choice = event.submitter?.value ?? actions[0].value;
      dialog.close();
    });
    dialog.addEventListener('cancel', (event) => { if (!dismissible) event.preventDefault(); });
    dialog.addEventListener('click', (event) => { if (dismissible && event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      const data = new FormData(form);
      dialog.remove();
      resolve({ value: choice, data });
    }, { once: true });
    dialog.showModal();
  });
}
