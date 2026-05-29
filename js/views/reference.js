// reference.js — searchable command reference with category filters and a
// detail panel per command.

import { el, debounce } from '../core/dom.js';
import { page, card, codeBlock, badge } from '../components/ui.js';
import { commands, commandCategories } from '../../data/commands.js';

export function renderReference() {
  let query = '';
  let category = 'All';
  const listWrap = el('div', { class: 'ref-list' });
  const detailWrap = el('div', { class: 'ref-detail' });

  const searchInput = el('input', {
    class: 'field', type: 'search', placeholder: 'Search commands…', 'aria-label': 'Search commands',
    oninput: debounce((e) => { query = e.target.value.toLowerCase(); renderList(); }, 120),
  });

  const cats = ['All', ...commandCategories];
  const catBar = el('div', { class: 'chip-bar' }, cats.map((c) =>
    el('button', { class: 'chip' + (c === category ? ' active' : ''), onclick: (e) => {
      category = c; catBar.querySelectorAll('.chip').forEach((x) => x.classList.remove('active'));
      e.currentTarget.classList.add('active'); renderList();
    } }, c)
  ));

  function filtered() {
    return commands.filter((c) =>
      (category === 'All' || c.category === category) &&
      (!query || c.name.toLowerCase().includes(query) || c.summary.toLowerCase().includes(query))
    );
  }

  function renderList() {
    const items = filtered();
    listWrap.replaceChildren(...items.map((c) =>
      el('button', { class: 'ref-item', onclick: () => showDetail(c.id), id: 'reflist-' + c.id }, [
        el('code', { class: 'ref-name' }, c.name),
        el('span', { class: 'ref-sum' }, c.summary),
        el('span', { class: 'ref-cat' }, c.category),
      ])
    ));
    if (items.length === 0) listWrap.append(el('p', { class: 'muted' }, 'No commands match.'));
  }

  function showDetail(id) {
    const c = commands.find((x) => x.id === id);
    detailWrap.replaceChildren(
      card([
        el('div', { class: 'detail-head' }, [el('h2', {}, c.name), badge(c.category)]),
        el('p', { class: 'lead' }, c.summary),
        section('Description', el('p', {}, c.description)),
        section('Syntax', codeBlock(c.syntax)),
        section('Platform equivalents', el('table', { class: 'plat-table' }, [
          el('tbody', {}, [
            row('macOS', c.platforms.mac), row('Linux', c.platforms.linux),
            row('Windows (cmd)', c.platforms.windows), row('PowerShell', c.platforms.powershell),
          ]),
        ])),
        section('Examples', el('div', {}, c.examples.map((ex) =>
          el('div', { class: 'example' }, [codeBlock(ex.cmd), ex.out && el('pre', { class: 'example-out' }, ex.out)])
        ))),
        c.useCases.length && section('Common use cases', list(c.useCases)),
        c.mistakes.length && section('Common mistakes', list(c.mistakes, 'mistakes')),
        c.related.length && section('Related', el('div', { class: 'related-chips' }, c.related.map((r) => {
          const rc = commands.find((x) => x.id === r);
          return rc ? el('button', { class: 'chip', onclick: () => showDetail(r) }, rc.name) : null;
        }).filter(Boolean))),
      ]),
    );
    detailWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  renderList();
  // Open from hash if present.
  const hashId = location.hash.split('#')[2];
  if (hashId && commands.find((c) => c.id === hashId)) showDetail(hashId);
  else if (commands[0]) showDetail(commands[0].id);

  return page('Command Reference', 'Every command with syntax, examples, platform differences and pitfalls.', [
    el('div', { class: 'ref-toolbar' }, [searchInput, catBar]),
    el('div', { class: 'ref-layout' }, [listWrap, detailWrap]),
  ]);
}

function section(title, body) {
  return el('div', { class: 'detail-section' }, [el('h3', {}, title), body]);
}
function row(label, value) {
  return el('tr', {}, [el('th', { scope: 'row' }, label), el('td', {}, [el('code', {}, value)])]);
}
function list(items, cls = '') {
  return el('ul', { class: 'bullet ' + cls }, items.map((i) => el('li', {}, i)));
}
