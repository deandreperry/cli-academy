// router.js — minimal hash-based router. Routes map a path to a view factory
// that returns a DOM node. Supports params like #/module/3.

export class Router {
  constructor(outlet) {
    this.outlet = outlet;
    this.routes = [];
    this.notFound = null;
    this.current = null;
    this.afterRender = null;
    window.addEventListener('hashchange', () => this.resolve());
  }

  add(pattern, factory, meta = {}) {
    // pattern like '/module/:id'
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => {
      keys.push(m.slice(1));
      return '([^/]+)';
    }) + '$');
    this.routes.push({ pattern, regex, keys, factory, meta });
    return this;
  }

  setNotFound(factory) { this.notFound = factory; return this; }

  navigate(path) {
    if (location.hash === '#' + path) this.resolve();
    else location.hash = path;
  }

  parse() {
    // Route path is everything before an optional secondary `#anchor`, which
    // views use for deep-linking (e.g. #/reference#pwd opens the pwd command).
    let hash = location.hash.replace(/^#/, '') || '/';
    const anchorIdx = hash.indexOf('#');
    if (anchorIdx !== -1) hash = hash.slice(0, anchorIdx);
    return hash || '/';
  }

  resolve() {
    const path = this.parse();
    for (const route of this.routes) {
      const match = route.regex.exec(path);
      if (match) {
        const params = {};
        route.keys.forEach((k, i) => { params[k] = decodeURIComponent(match[i + 1]); });
        this.render(route, params, path);
        return;
      }
    }
    if (this.notFound) {
      this.swap(this.notFound({}));
    }
  }

  render(route, params, path) {
    this.current = { route, params, path };
    const node = route.factory(params);
    this.swap(node);
    if (this.afterRender) this.afterRender(this.current);
  }

  swap(node) {
    this.outlet.scrollTop = 0;
    this.outlet.replaceChildren(node);
    // Move focus to main heading for screen readers.
    const heading = node.querySelector('h1, h2, [tabindex="-1"]');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }
  }
}
