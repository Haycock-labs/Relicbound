import { html, render } from '../utils/dom.js';

/** Shows a short message. With an `action`, it stays until used or closed. */
export function showToast(message, { action = null, duration = 4500 } = {}) {
  const region = document.getElementById('toasts');
  const toast = document.createElement('div');
  toast.className = 'toast';
  render(toast, html`<p>${message}</p>${action ? html`
    <button class="button button--small button--primary" type="button">${action.label}</button>
    <button class="button button--small button--quiet" type="button">Later</button>` : ''}`);
  const [run, later] = toast.querySelectorAll('button');
  run?.addEventListener('click', () => { toast.remove(); action.run(); });
  later?.addEventListener('click', () => toast.remove());
  region.append(toast);
  if (!action) setTimeout(() => toast.remove(), duration);
}
