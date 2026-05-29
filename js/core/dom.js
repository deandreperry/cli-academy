// dom.js — tiny DOM helper utilities used across the app.

/** querySelector shorthand scoped to an optional root. */
export const qs = (sel, root = document) => root.querySelector(sel);

/** querySelectorAll returning a real array. */
export const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/**
 * Create an element with attributes, dataset, events and children.
 * el('button', { class: 'btn', onclick: fn, 'aria-label': 'x' }, ['Hello'])
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'html') node.innerHTML = value;
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(node.style, value);
    } else if (value === true) {
      node.setAttribute(key, '');
    } else {
      node.setAttribute(key, value);
    }
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Replace all children of a node. */
export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

/** Escape a string for safe insertion into HTML. */
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Simple debounce. */
export function debounce(fn, ms = 200) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/** Live-region announcer for screen readers. */
let liveRegion;
export function announce(message, assertive = false) {
  if (!liveRegion) {
    liveRegion = el('div', {
      'aria-live': 'polite',
      'aria-atomic': 'true',
      class: 'sr-only',
      id: 'a11y-live-region',
    });
    document.body.append(liveRegion);
  }
  liveRegion.setAttribute('aria-live', assertive ? 'assertive' : 'polite');
  liveRegion.textContent = '';
  // Force re-announcement by clearing first.
  requestAnimationFrame(() => { liveRegion.textContent = message; });
}

/** Format a number with thousands separators. */
export const fmt = (n) => Number(n).toLocaleString();
