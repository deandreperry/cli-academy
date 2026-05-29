// git.js — interactive Git simulator. A self-contained Git model (commits,
// branches, HEAD, staging) with a live visual graph of commits and branches.

import { el, clear } from '../core/dom.js';
import { page, card, button } from '../components/ui.js';

export function renderGit() {
  const model = new GitModel();
  const graphWrap = el('div', { class: 'git-graph' });
  const stateWrap = el('div', { class: 'git-state' });
  const log = el('div', { class: 'git-console', role: 'log', 'aria-live': 'polite' });

  const input = el('input', {
    class: 'field git-input', type: 'text', placeholder: 'try: git init', 'aria-label': 'Git command',
    autocomplete: 'off', spellcheck: 'false',
    onkeydown: (e) => { if (e.key === 'Enter') run(e.target.value); },
  });

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    print(`$ ${cmd}`, 'in');
    const res = model.exec(cmd);
    print(res.text, res.error ? 'err' : 'out');
    input.value = '';
    render();
  }

  function print(text, type) {
    text.split('\n').forEach((t) => log.append(el('div', { class: 'gc-line gc-' + type }, t)));
    log.scrollTop = log.scrollHeight;
  }

  function render() {
    renderGraph();
    renderState();
  }

  function renderGraph() {
    clear(graphWrap);
    if (model.commits.length === 0) {
      graphWrap.append(el('p', { class: 'muted' }, 'No commits yet. Run `git init` then make your first commit.'));
      return;
    }
    // Assign a row to each branch for lane coloring.
    const branchNames = Object.keys(model.branches);
    const colors = ['#34d399', '#60a5fa', '#a78bfa', '#f59e0b', '#f472b6'];
    const colorFor = (b) => colors[branchNames.indexOf(b) % colors.length];

    const rail = el('div', { class: 'git-rail' });
    model.commits.forEach((c, i) => {
      const tipBranches = branchNames.filter((b) => model.branches[b] === c.id);
      rail.append(el('div', { class: 'git-commit-row' }, [
        el('span', { class: 'git-node', style: { background: colorFor(c.branch) } }, ''),
        i < model.commits.length - 1 && el('span', { class: 'git-edge' }),
        el('div', { class: 'git-commit-info' }, [
          el('span', { class: 'git-hash' }, c.id),
          el('span', { class: 'git-msg' }, c.message),
          ...tipBranches.map((b) => el('span', {
            class: 'git-branch-tag' + (model.head === b ? ' head' : ''),
            style: { background: colorFor(b) + '22', color: colorFor(b), borderColor: colorFor(b) },
          }, b + (model.head === b ? ' (HEAD)' : ''))),
        ]),
      ]));
    });
    graphWrap.append(rail);
  }

  function renderState() {
    clear(stateWrap);
    stateWrap.append(
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'HEAD'), el('code', {}, model.initialized ? model.head : '—')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Branches'), el('code', {}, model.initialized ? Object.keys(model.branches).join(', ') : '—')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Staged'), el('code', {}, model.staged.length ? model.staged.join(', ') : 'nothing')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Working dir'), el('code', {}, model.working.length ? model.working.join(', ') : 'clean')]),
    );
  }

  const quick = ['git init', 'echo > file.txt', 'git add .', 'git commit -m "first"', 'git checkout -b feature', 'git commit -m "feature work"', 'git checkout main', 'git merge feature'];
  const quickBar = el('div', { class: 'git-quick' }, quick.map((q) =>
    el('button', { class: 'chip', onclick: () => run(q) }, q)
  ));

  render();

  return page('🌿 Git Academy', 'A safe Git simulator. Run commands and watch commits, branches and merges form before your eyes.', [
    el('div', { class: 'git-layout' }, [
      card([el('h3', {}, 'Commit graph'), graphWrap], { class: 'git-graph-card' }),
      el('div', { class: 'git-side' }, [
        card([el('h3', {}, 'Repository state'), stateWrap], { class: 'git-state-card' }),
        card([
          el('h3', {}, 'Console'),
          log,
          input,
          el('p', { class: 'muted small' }, 'Tap a command to run it:'),
          quickBar,
        ], { class: 'git-console-card' }),
      ]),
    ]),
  ]);
}

// --- The Git model -------------------------------------------------------

let _hash = 0;
const shortHash = () => (0x3f2a1b + _hash++ * 0x111).toString(16).slice(0, 7);

class GitModel {
  constructor() {
    this.initialized = false;
    this.commits = [];
    this.branches = {};
    this.head = null;
    this.staged = [];
    this.working = [];
  }

  exec(cmd) {
    const t = cmd.split(/\s+/);
    if (t[0] === 'echo') { const f = cmd.match(/>\s*(\S+)/); if (f && !this.working.includes(f[1])) this.working.push(f[1]); return { text: `created ${f ? f[1] : 'file'}` }; }
    if (t[0] !== 'git') return { error: true, text: `command not found: ${t[0]} (this simulator only runs git + echo)` };

    switch (t[1]) {
      case 'init': return this.init();
      case 'status': return this.status();
      case 'add': return this.add(t.slice(2));
      case 'commit': return this.commit(cmd);
      case 'branch': return this.branch(t[2]);
      case 'checkout': return this.checkout(t);
      case 'switch': return this.checkout(['git', 'checkout', ...t.slice(2)]);
      case 'merge': return this.merge(t[2]);
      case 'log': return this.log();
      default: return { error: true, text: `git: '${t[1]}' is not supported in this simulator.` };
    }
  }

  needInit() { return !this.initialized ? { error: true, text: 'fatal: not a git repository (run: git init)' } : null; }

  init() {
    if (this.initialized) return { text: 'Reinitialized existing Git repository' };
    this.initialized = true;
    this.branches = { main: null };
    this.head = 'main';
    this.working = ['file.txt'];
    return { text: 'Initialized empty Git repository on branch main' };
  }

  status() {
    const e = this.needInit(); if (e) return e;
    let s = `On branch ${this.head}\n`;
    if (this.staged.length) s += `Changes to be committed:\n  ${this.staged.join(', ')}\n`;
    if (this.working.length) s += `Untracked/changed files:\n  ${this.working.join(', ')}\n`;
    if (!this.staged.length && !this.working.length) s += 'nothing to commit, working tree clean';
    return { text: s.trim() };
  }

  add(args) {
    const e = this.needInit(); if (e) return e;
    if (this.working.length === 0) return { text: 'Nothing to add.' };
    if (args[0] === '.' || args.length === 0) { this.staged.push(...this.working); this.working = []; }
    else { args.forEach((a) => { const i = this.working.indexOf(a); if (i >= 0) { this.staged.push(a); this.working.splice(i, 1); } }); }
    return { text: '' };
  }

  commit(cmd) {
    const e = this.needInit(); if (e) return e;
    const m = cmd.match(/-m\s+["']?(.+?)["']?$/);
    if (!m) return { error: true, text: 'Add a message: git commit -m "your message"' };
    if (this.staged.length === 0) return { error: true, text: 'nothing to commit (use git add first)' };
    const id = shortHash();
    const parent = this.branches[this.head];
    this.commits.push({ id, message: m[1], branch: this.head, parent });
    this.branches[this.head] = id;
    this.staged = [];
    return { text: `[${this.head} ${id}] ${m[1]}` };
  }

  branch(name) {
    const e = this.needInit(); if (e) return e;
    if (!name) return { text: Object.keys(this.branches).map((b) => (b === this.head ? '* ' : '  ') + b).join('\n') };
    this.branches[name] = this.branches[this.head];
    return { text: `Created branch ${name}` };
  }

  checkout(t) {
    const e = this.needInit(); if (e) return e;
    let name = t[2];
    if (t[2] === '-b') { name = t[3]; this.branches[name] = this.branches[this.head]; }
    if (!(name in this.branches)) return { error: true, text: `error: pathspec '${name}' did not match any branch` };
    this.head = name;
    return { text: `Switched to branch '${name}'` };
  }

  merge(name) {
    const e = this.needInit(); if (e) return e;
    if (!(name in this.branches)) return { error: true, text: `merge: ${name} - not something we can merge` };
    if (this.branches[name] === this.branches[this.head]) return { text: 'Already up to date.' };
    const id = shortHash();
    this.commits.push({ id, message: `Merge branch '${name}' into ${this.head}`, branch: this.head, parent: this.branches[this.head], merge: this.branches[name] });
    this.branches[this.head] = id;
    return { text: `Merged ${name} into ${this.head} (${id})` };
  }

  log() {
    const e = this.needInit(); if (e) return e;
    if (!this.commits.length) return { text: 'No commits yet.' };
    return { text: this.commits.slice().reverse().map((c) => `${c.id}  ${c.message}`).join('\n') };
  }
}
