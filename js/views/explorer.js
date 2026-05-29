// explorer.js — split view: a live filesystem tree that updates as the user
// types commands in the adjacent terminal.

import { el, clear } from '../core/dom.js';
import { store } from '../core/store.js';
import { page } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';

export function renderExplorer() {
  const treeWrap = el('div', { class: 'fs-tree', role: 'tree', 'aria-label': 'Filesystem' });
  const term = new TerminalWidget({
    os: store.get().os,
    title: 'explorer — zsh',
    onCommand: () => renderTree(),
  });

  function renderTree() {
    clear(treeWrap);
    treeWrap.append(nodeEl(term.shell.fs.home, 0, term));
  }

  function nodeEl(node, depth, t) {
    const isCwd = node === t.shell.fs.cwd;
    const row = el('div', {
      class: 'fs-row' + (isCwd ? ' current' : ''),
      role: 'treeitem',
      style: { paddingLeft: depth * 16 + 10 + 'px' },
    }, [
      el('span', { class: 'fs-icon', 'aria-hidden': 'true' }, node.type === 'dir' ? '📁' : '📄'),
      el('span', { class: 'fs-name' }, node === t.shell.fs.home ? '~' : node.name),
      isCwd && el('span', { class: 'fs-here' }, 'you are here'),
    ]);
    const container = el('div', {}, [row]);
    if (node.type === 'dir') {
      const kids = Array.from(node.children.values()).sort((a, b) => {
        if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      for (const k of kids) container.append(nodeEl(k, depth + 1, t));
    }
    return container;
  }

  renderTree();

  return page('Filesystem Explorer', 'Watch the folder tree change in real time as you run commands. The highlighted row is your current directory.', [
    el('div', { class: 'explorer-layout' }, [
      el('div', { class: 'explorer-tree-panel' }, [
        el('div', { class: 'panel-head' }, '📂 Tree'),
        treeWrap,
      ]),
      el('div', { class: 'explorer-term-panel' }, [term.el]),
    ]),
  ]);
}
