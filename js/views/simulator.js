// simulator.js — the free-play terminal sandbox with a command cheat sheet.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';

const CHEATS = [
  ['pwd', 'where am I?'],
  ['ls', 'list files'],
  ['cd <dir>', 'enter a folder'],
  ['cd ..', 'go up'],
  ['mkdir <name>', 'make a folder'],
  ['touch <file>', 'make a file'],
  ['cat <file>', 'show contents'],
  ['grep error logs/app.log', 'search text'],
  ['cat logs/app.log | grep error', 'pipe output'],
  ['chmod 755 scripts/deploy.sh', 'change permissions'],
  ['mv a b', 'move / rename'],
  ['cp a b', 'copy'],
  ['rm <file>', 'delete'],
  ['tree', 'show the tree'],
  ['clear', 'clear screen'],
];

export function renderSimulator() {
  const term = new TerminalWidget({ os: store.get().os, title: 'sandbox — ' + (store.get().os === 'windows' ? 'cmd' : 'zsh') });

  const cheats = el('div', { class: 'cheat-grid' }, CHEATS.map(([c, d]) =>
    el('button', {
      class: 'cheat',
      onclick: () => { term.input.value = c.replace(/<.*?>/g, ''); term.focus(); term.syncCursor(); },
      title: 'Insert into terminal',
    }, [el('code', {}, c), el('span', { class: 'cheat-desc' }, d)])
  ));

  return page('Terminal Simulator', 'A safe sandbox with a fake filesystem. Nothing here touches your real computer — experiment freely.', [
    el('div', { class: 'sim-layout' }, [
      el('div', { class: 'sim-term' }, [
        term.el,
        el('p', { class: 'muted small term-tips' }, 'Tips: ↑ / ↓ for history · Tab to autocomplete · Ctrl+L to clear · try  mkdir project && cd project && touch index.html'),
      ]),
      card([
        el('h3', {}, 'Quick reference'),
        el('p', { class: 'muted small' }, 'Click a command to drop it into the terminal.'),
        cheats,
        el('hr'),
        button('Reset sandbox', () => location.reload()),
      ], { class: 'sim-side' }),
    ]),
  ]);
}
