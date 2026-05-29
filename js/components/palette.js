// palette.js — global search command palette (Cmd/Ctrl+K). Searches across
// commands, lessons, terminology, shortcuts, errors and modules.

import { el, clear, debounce } from '../core/dom.js';
import { search } from '../core/search.js';

let overlay, input, results, activeIndex = 0, current = [];

export function initPalette(navigate) {
  overlay = el('div', { class: 'palette-overlay', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Global search' });
  input = el('input', {
    class: 'palette-input', type: 'text', placeholder: 'Search commands, lessons, terms, errors…',
    'aria-label': 'Search', autocomplete: 'off', spellcheck: 'false',
  });
  results = el('div', { class: 'palette-results', role: 'listbox' });

  const box = el('div', { class: 'palette-box' }, [
    el('div', { class: 'palette-head' }, [el('span', { class: 'palette-icon' }, '🔎'), input, el('kbd', { class: 'palette-esc' }, 'Esc')]),
    results,
    el('div', { class: 'palette-foot muted small' }, '↑ ↓ to navigate · Enter to open · Esc to close'),
  ]);
  overlay.append(box);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.body.append(overlay);

  input.addEventListener('input', debounce(() => renderResults(navigate), 80));
  input.addEventListener('keydown', (e) => onKey(e, navigate));

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    if (e.key === 'Escape' && !overlay.hidden) close();
    if (e.key === '/' && document.activeElement === document.body) { e.preventDefault(); open(); }
  });

  return { open, close };
}

export function open() {
  overlay.hidden = false;
  input.value = '';
  activeIndex = 0;
  renderResults();
  requestAnimationFrame(() => input.focus());
}

function close() {
  overlay.hidden = true;
}

function renderResults(navigate) {
  current = search(input.value);
  clear(results);
  if (!input.value.trim()) {
    results.append(el('p', { class: 'palette-hint muted' }, 'Start typing to search across the whole academy.'));
    return;
  }
  if (current.length === 0) {
    results.append(el('p', { class: 'palette-hint muted' }, 'No results.'));
    return;
  }
  current.forEach((item, i) => {
    results.append(el('button', {
      class: 'palette-result' + (i === activeIndex ? ' active' : ''),
      role: 'option', 'aria-selected': i === activeIndex ? 'true' : 'false',
      onclick: () => go(item, navigate),
    }, [
      el('span', { class: 'pr-type' }, item.type),
      el('span', { class: 'pr-label' }, item.label),
      el('span', { class: 'pr-sub' }, item.sub || ''),
    ]));
  });
}

function onKey(e, navigate) {
  if (e.key === 'ArrowDown') { e.preventDefault(); activeIndex = Math.min(activeIndex + 1, current.length - 1); paintActive(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); activeIndex = Math.max(activeIndex - 1, 0); paintActive(); }
  else if (e.key === 'Enter') { e.preventDefault(); if (current[activeIndex]) go(current[activeIndex], navigate); }
}

function paintActive() {
  const items = results.querySelectorAll('.palette-result');
  items.forEach((n, i) => {
    n.classList.toggle('active', i === activeIndex);
    n.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    if (i === activeIndex) n.scrollIntoView({ block: 'nearest' });
  });
}

function go(item, navigate) {
  close();
  if (navigate) navigate(item.route);
  else location.hash = item.route;
}
