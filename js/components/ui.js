// ui.js — small reusable view-building helpers shared by all pages.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';

export function page(title, subtitle, children = []) {
  return el('div', { class: 'page' }, [
    title && el('header', { class: 'page-head' }, [
      el('h1', { class: 'page-title', tabindex: '-1' }, title),
      subtitle && el('p', { class: 'page-sub' }, subtitle),
    ]),
    ...(Array.isArray(children) ? children : [children]),
  ]);
}

export function card(children, attrs = {}) {
  return el('div', { class: 'card ' + (attrs.class || ''), ...stripClass(attrs) }, children);
}

function stripClass(attrs) {
  const { class: _c, ...rest } = attrs;
  return rest;
}

export function button(label, onClick, opts = {}) {
  return el('button', {
    class: `btn ${opts.variant ? 'btn-' + opts.variant : ''} ${opts.class || ''}`,
    onclick: onClick,
    type: 'button',
    ...(opts.ariaLabel ? { 'aria-label': opts.ariaLabel } : {}),
    ...(opts.disabled ? { disabled: true } : {}),
  }, opts.icon ? [el('span', { 'aria-hidden': 'true' }, opts.icon), ' ', label] : label);
}

export function link(label, href, opts = {}) {
  return el('a', { class: `btn ${opts.variant ? 'btn-' + opts.variant : ''} ${opts.class || ''}`, href }, label);
}

export function badge(text, variant = '') {
  return el('span', { class: `pill ${variant}` }, text);
}

export function progressBar(pct, label) {
  return el('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': label || 'progress' }, [
    el('div', { class: 'progress-fill', style: { width: Math.min(100, pct) + '%' } }),
  ]);
}

/** OS selector tabs that re-render a panel on change. */
export function osTabs(onChange, initial) {
  const current = initial || store.get().os;
  const opts = [
    { id: 'mac', label: 'macOS' },
    { id: 'windows', label: 'Windows (cmd)' },
    { id: 'powershell', label: 'PowerShell' },
    { id: 'linux', label: 'Linux' },
  ];
  const wrap = el('div', { class: 'ostabs', role: 'tablist', 'aria-label': 'Operating system' });
  let active = current === 'windows' ? 'windows' : current === 'linux' ? 'linux' : 'mac';
  function render() {
    wrap.replaceChildren(...opts.map((o) =>
      el('button', {
        class: 'ostab' + (o.id === active ? ' active' : ''),
        role: 'tab',
        'aria-selected': o.id === active ? 'true' : 'false',
        onclick: () => { active = o.id; render(); onChange(active); },
      }, o.label)
    ));
  }
  render();
  return wrap;
}

/** Map an OS id to the command-variant key used in data. */
export function osKey(osId) {
  if (osId === 'powershell') return 'powershell';
  if (osId === 'windows') return 'windows';
  if (osId === 'linux') return 'linux';
  return 'mac';
}

/** A code block with a copy button. */
export function codeBlock(code, opts = {}) {
  const copyBtn = el('button', {
    class: 'copy-btn', type: 'button', 'aria-label': 'Copy command',
    onclick: async () => {
      try { await navigator.clipboard.writeText(code); copyBtn.textContent = 'Copied!'; }
      catch { copyBtn.textContent = 'Copy failed'; }
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1200);
    },
  }, 'Copy');
  return el('div', { class: 'codeblock ' + (opts.class || '') }, [
    el('pre', {}, [el('code', {}, code)]),
    copyBtn,
  ]);
}

export function emptyState(icon, title, desc) {
  return el('div', { class: 'empty' }, [
    el('div', { class: 'empty-icon', 'aria-hidden': 'true' }, icon),
    el('h3', {}, title),
    desc && el('p', {}, desc),
  ]);
}

export function statTile(value, label, icon) {
  return el('div', { class: 'stat-tile' }, [
    icon && el('div', { class: 'stat-icon', 'aria-hidden': 'true' }, icon),
    el('div', { class: 'stat-value' }, String(value)),
    el('div', { class: 'stat-label' }, label),
  ]);
}

/** Toast notification (XP gains, badges). */
export function toast(message, icon = '✨') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = el('div', { id: 'toast-container', class: 'toast-container', 'aria-live': 'polite' });
    document.body.append(container);
  }
  const node = el('div', { class: 'toast' }, [el('span', { 'aria-hidden': 'true' }, icon), el('span', {}, message)]);
  container.append(node);
  requestAnimationFrame(() => node.classList.add('show'));
  setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => node.remove(), 300);
  }, 2600);
}
