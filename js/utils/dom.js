/** Safe HTML templating and path helpers. */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);

class SafeHtml {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

function toText(value) {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (Array.isArray(value)) return value.map(toText).join('');
  return value instanceof SafeHtml ? value.text : escapeHtml(value);
}

/** Tagged template. Every interpolated value is escaped unless it came from `html` or `raw`. */
export const html = (strings, ...values) =>
  new SafeHtml(strings.reduce((out, part, i) => out + toText(values[i - 1]) + part));

/** Marks a string as trusted markup. Only for constants in this codebase, never for player input. */
export const raw = (text) => new SafeHtml(text);

export function render(root, content) {
  root.innerHTML = toText(content);
}

const ROOT = new URL('../../', import.meta.url);
/** Resolves a project path wherever the game is hosted, including /<repository>/ on GitHub Pages. */
export const assetUrl = (path) => new URL(path, ROOT).href;

/** Adds a delegated click listener for elements carrying `data-action`. */
export function onAction(root, handlers) {
  root.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (target && root.contains(target)) handlers[target.dataset.action]?.(target, event);
  });
}
