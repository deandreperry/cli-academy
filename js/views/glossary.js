// glossary.js — searchable terminology dictionary with expandable cards.

import { el, debounce } from '../core/dom.js';
import { page, card } from '../components/ui.js';
import { terminology } from '../../data/terminology.js';

export function renderGlossary(navigate) {
  let query = '';
  const grid = el('div', { class: 'glossary-grid' });

  const searchInput = el('input', {
    class: 'field', type: 'search', placeholder: 'Search terminology…', 'aria-label': 'Search terminology',
    oninput: debounce((e) => { query = e.target.value.toLowerCase(); render(); }, 120),
  });

  function render() {
    const items = terminology.filter((t) =>
      !query || t.term.toLowerCase().includes(query) || t.definition.toLowerCase().includes(query)
    );
    grid.replaceChildren(...items.map(termCard));
    if (items.length === 0) grid.append(el('p', { class: 'muted' }, 'No terms match.'));
  }

  function termCard(t) {
    const node = card([
      el('div', { id: t.id }),
      el('h3', { class: 'term-title' }, t.term),
      el('p', { class: 'term-short' }, t.short),
      el('p', { class: 'term-def' }, t.definition),
      el('div', { class: 'term-example' }, [el('span', { class: 'term-label' }, 'Example'), el('code', {}, t.example)]),
      el('pre', { class: 'term-visual' }, t.visual),
      t.related.length && el('div', { class: 'related-chips' }, [
        el('span', { class: 'term-label' }, 'Related:'),
        ...t.related.map((r) => {
          const rt = terminology.find((x) => x.id === r);
          return rt ? el('button', { class: 'chip', onclick: () => { document.getElementById(r)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, rt.term) : null;
        }).filter(Boolean),
      ]),
    ], { class: 'term-card' });
    return node;
  }

  render();
  setTimeout(() => {
    const hashId = location.hash.split('#')[2];
    if (hashId) document.getElementById(hashId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 50);

  return page('Terminology Dictionary', 'Plain-English definitions of every command-line concept, with examples and visuals.', [
    el('div', { class: 'ref-toolbar' }, [searchInput]),
    grid,
  ]);
}
