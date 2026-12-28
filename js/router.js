/**
 * Hash router. Hash addresses never reach the server, so they work on GitHub Pages
 * from any folder without rewrite rules.
 */
export function matchRoute(routes, hash) {
  const parts = hash.replace(/^#?\/?/, '').split('/').filter(Boolean);
  for (const route of routes) {
    const pattern = route.path.split('/');
    if (pattern.length !== parts.length) continue;
    const params = {};
    const matched = pattern.every((segment, i) => {
      if (!segment.startsWith(':')) return segment === parts[i];
      try { params[segment.slice(1)] = decodeURIComponent(parts[i]); } catch { return false; }
      return true;
    });
    if (matched) return { route, params, path: parts.join('/') };
  }
  return null;
}

export class Router {
  /**
   * @param {object} options
   * @param {{path: string}[]} options.routes
   * @param {(match: object) => string|null} options.guard  returns a path to redirect to, or null
   * @param {(match: object) => void} options.onChange
   */
  constructor({ routes, guard, onChange, fallback }) {
    Object.assign(this, { routes, guard, onChange, fallback });
    this.current = null;
    this.handle = this.handle.bind(this);
  }

  start() {
    window.addEventListener('hashchange', this.handle);
    this.handle();
  }

  go(path, { replace = false } = {}) {
    if (replace) {
      history.replaceState(null, '', `#/${path}`);
      this.handle();
    } else if (location.hash === `#/${path}`) this.handle();
    else location.hash = `#/${path}`;
  }

  handle() {
    const match = matchRoute(this.routes, location.hash);
    const redirect = match ? this.guard(match) : this.fallback;
    if (redirect) { this.go(redirect, { replace: true }); return; }
    this.current = match;
    this.onChange(match);
  }
}
