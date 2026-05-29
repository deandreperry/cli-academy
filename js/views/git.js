// git.js — interactive Git simulator plus a compact Git/GitHub guide based on
// common cheat-sheet workflows: configure, create, change, branch, sync, clear,
// recover, and collaborate.

import { el, clear } from '../core/dom.js';
import { page, card, button, badge } from '../components/ui.js';

const GUIDE = [
  {
    title: 'Install and configure',
    summary: 'Set your identity once so commits show the right name and email.',
    commands: [
      ['git config --global color.ui auto', 'Enable helpful colored command output.'],
      ['git config --global user.email "you@example.com"', 'Set the email attached to commits.'],
      ['git config --global user.name "Your Name"', 'Set the name attached to commits.'],
      ['git clone <url>', 'Download an existing repository with its commits and branches.'],
    ],
  },
  {
    title: 'Create and inspect repositories',
    summary: 'Start a local repo, check where you are, and understand what changed.',
    commands: [
      ['git init', 'Turn the current folder into a Git repository.'],
      ['git status', 'Show the current branch, staged files, and working changes.'],
      ['git diff', 'Show unstaged content changes.'],
      ['git log', 'List commit history for the current branch.'],
      ['git show <commit>', 'Inspect one commit and its changed files.'],
      ['git log --follow <file>', 'View the history of a file, including renames.'],
    ],
  },
  {
    title: 'Make changes',
    summary: 'Move work from your folder, to staging, to permanent history.',
    commands: [
      ['git add <file>', 'Stage a file for the next commit.'],
      ['git add .', 'Stage all current changes.'],
      ['git commit -m "message"', 'Record staged snapshots in history.'],
      ['.gitignore', 'Tell Git which local files should stay untracked.'],
    ],
  },
  {
    title: 'Branches and GitHub Flow',
    summary: 'Create focused work, discuss it in a pull request, then merge it.',
    commands: [
      ['git branch <name>', 'Create a branch at the current commit.'],
      ['git checkout <name>', 'Switch to an existing branch.'],
      ['git checkout -b <name>', 'Create and switch to a branch.'],
      ['git switch -c <name>', 'Modern create-and-switch shortcut.'],
      ['git merge <branch>', 'Bring another branch into the current branch.'],
      ['git branch -d <name>', 'Delete a branch after it is merged.'],
    ],
  },
  {
    title: 'Synchronize with GitHub',
    summary: 'Move commits between your local repository and the remote on GitHub.',
    commands: [
      ['git remote -v', 'List remote repository URLs.'],
      ['git remote add origin <url>', 'Attach a GitHub repository as origin.'],
      ['git fetch', 'Download remote branch history without merging it.'],
      ['git pull', 'Fetch, then merge remote commits into the current branch.'],
      ['git push', 'Upload local branch commits to GitHub.'],
    ],
  },
  {
    title: 'Clear, unstage, and recover',
    summary: 'Clear console clutter, unstage files, discard work, or carefully reset history.',
    commands: [
      ['clear', 'Clear the Git Academy console output.'],
      ['git restore --staged <file>', 'Remove a file from staging but keep your local edits.'],
      ['git restore <file>', 'Discard unstaged edits to a tracked file.'],
      ['git clean -fd', 'Remove untracked files and folders. Use carefully.'],
      ['git reset <commit>', 'Move history back while preserving changes locally.'],
      ['git reset --hard <commit>', 'Discard history and working changes back to a commit. Use with caution.'],
    ],
  },
];

const GLOSSARY = [
  ['Git', 'Distributed version control that stores snapshots of a project.'],
  ['GitHub', 'A platform for hosting and collaborating on Git repositories.'],
  ['Commit', 'A saved snapshot of your repository with a unique hash.'],
  ['Branch', 'A movable pointer to a commit.'],
  ['Clone', 'A local copy of a repository with commits and branches.'],
  ['Remote', 'A shared repository, often on GitHub, used to exchange changes.'],
  ['Fork', 'A GitHub-owned copy of another repository.'],
  ['Pull request', 'A place to compare, discuss, review, and merge branch changes.'],
  ['HEAD', 'The current branch, tag, or commit your working directory points at.'],
];

const QUICK = [
  'git init',
  'git status',
  'echo > file.txt',
  'git add .',
  'git commit -m "first commit"',
  'git checkout -b feature',
  'echo > feature.txt',
  'git add .',
  'git commit -m "feature work"',
  'git checkout main',
  'git merge feature',
  'git branch -d feature',
  'git remote add origin https://github.com/octo/repo.git',
  'git push',
  'git restore --staged file.txt',
  'clear',
];

export function renderGit() {
  const model = new GitModel();
  const graphWrap = el('div', { class: 'git-graph' });
  const stateWrap = el('div', { class: 'git-state' });
  const log = el('div', { class: 'git-console', role: 'log', 'aria-live': 'polite' });

  const input = el('input', {
    class: 'field git-input',
    type: 'text',
    placeholder: 'try: git init',
    'aria-label': 'Git command',
    autocomplete: 'off',
    spellcheck: 'false',
    onkeydown: (e) => { if (e.key === 'Enter') run(e.target.value); },
  });

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    if (cmd === 'clear' || cmd === 'cls') {
      clear(log);
      input.value = '';
      return;
    }
    print(`$ ${cmd}`, 'in');
    const res = model.exec(cmd);
    if (res.clear) clear(log);
    else print(res.text || '', res.error ? 'err' : 'out');
    input.value = '';
    render();
  }

  function print(text, type) {
    String(text || '').split('\n').forEach((t) => log.append(el('div', { class: 'gc-line gc-' + type }, t || ' ')));
    log.scrollTop = log.scrollHeight;
  }

  function render() {
    renderGraph();
    renderState();
  }

  function renderGraph() {
    clear(graphWrap);
    if (model.commits.length === 0) {
      graphWrap.append(el('p', { class: 'muted' }, 'No commits yet. Run git init, add a file, then commit it.'));
      return;
    }
    const branchNames = Object.keys(model.branches);
    const colors = ['#34d399', '#60a5fa', '#a78bfa', '#f59e0b', '#f472b6'];
    const colorFor = (b) => colors[Math.max(0, branchNames.indexOf(b)) % colors.length];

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
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'HEAD'), el('code', {}, model.initialized ? model.head : '-')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Branches'), el('code', {}, model.initialized ? Object.keys(model.branches).join(', ') : '-')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Remote'), el('code', {}, model.remoteName ? `${model.remoteName} -> ${model.remoteUrl}` : 'none')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Staged'), el('code', {}, model.staged.length ? model.staged.join(', ') : 'nothing')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Working dir'), el('code', {}, model.working.length ? model.working.join(', ') : 'clean')]),
      el('div', { class: 'git-stat' }, [el('span', { class: 'gs-label' }, 'Config'), el('code', {}, model.configSummary())]),
    );
  }

  const quickBar = el('div', { class: 'git-quick' }, QUICK.map((q) =>
    el('button', { class: 'chip', onclick: () => run(q) }, q)
  ));

  render();

  return page('🌿 Git Academy', 'A safe Git simulator and command map for everyday Git and GitHub workflows.', [
    el('div', { class: 'git-layout' }, [
      card([el('h3', {}, 'Commit graph'), graphWrap], { class: 'git-graph-card' }),
      el('div', { class: 'git-side' }, [
        card([el('h3', {}, 'Repository state'), stateWrap], { class: 'git-state-card' }),
        card([
          el('h3', {}, 'Console'),
          log,
          input,
          el('p', { class: 'muted small' }, 'Tap a command to run it. Use clear to wipe console output.'),
          quickBar,
        ], { class: 'git-console-card' }),
      ]),
    ]),
    renderFlow(),
    renderGuide(),
    renderGlossary(),
  ]);
}

function renderFlow() {
  const steps = [
    ['1', 'Create a feature branch from main', 'git checkout -b feature'],
    ['2', 'Commit changes on that branch', 'git add . && git commit -m "feature"'],
    ['3', 'Push and open a pull request on GitHub', 'git push'],
    ['4', 'Discuss, review, and make more commits', 'git status'],
    ['5', 'Merge the feature branch back to main', 'git checkout main && git merge feature'],
  ];

  return card([
    el('div', { class: 'detail-head' }, [el('h3', {}, 'GitHub Flow'), badge('collaboration')]),
    el('div', { class: 'git-flow-steps' }, steps.map(([num, title, cmd]) =>
      el('div', { class: 'git-flow-step' }, [
        el('span', { class: 'wf-num' }, num),
        el('div', {}, [
          el('strong', {}, title),
          el('code', {}, cmd),
        ]),
      ])
    )),
  ], { class: 'git-guide-card' });
}

function renderGuide() {
  return el('div', { class: 'git-guide' }, GUIDE.map((section) =>
    card([
      el('div', { class: 'detail-head' }, [el('h3', {}, section.title), badge(`${section.commands.length} commands`)]),
      el('p', { class: 'muted small' }, section.summary),
      el('div', { class: 'git-command-list' }, section.commands.map(([cmd, desc]) =>
        el('div', { class: 'git-command-row' }, [
          el('code', {}, cmd),
          el('span', {}, desc),
        ])
      )),
    ], { class: 'git-guide-card' })
  ));
}

function renderGlossary() {
  return card([
    el('div', { class: 'detail-head' }, [el('h3', {}, 'Git and GitHub glossary'), badge('quick reference')]),
    el('div', { class: 'git-glossary-grid' }, GLOSSARY.map(([term, desc]) =>
      el('div', { class: 'git-glossary-term' }, [
        el('strong', {}, term),
        el('span', { class: 'muted small' }, desc),
      ])
    )),
  ], { class: 'git-guide-card' });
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
    this.config = {};
    this.remoteName = null;
    this.remoteUrl = null;
    this.fetched = false;
  }

  exec(cmd) {
    const t = tokenize(cmd);
    if (t.length === 0) return { text: '' };
    if (t[0] === 'clear' || t[0] === 'cls') return { clear: true, text: '' };
    if (t[0] === 'echo' || t[0] === 'touch') return this.createFile(cmd, t);
    if (t[0] !== 'git') return { error: true, text: `command not found: ${t[0]} (this simulator runs git, echo, touch, and clear)` };

    switch (t[1]) {
      case 'config': return this.configCommand(t);
      case 'clone': return this.clone(t[2]);
      case 'init': return this.init();
      case 'status': return this.status();
      case 'add': return this.add(t.slice(2));
      case 'commit': return this.commit(cmd);
      case 'branch': return this.branch(t.slice(2));
      case 'checkout': return this.checkout(t);
      case 'switch': return this.switch(t);
      case 'merge': return this.merge(t[2]);
      case 'log': return this.log(t);
      case 'show': return this.show(t[2]);
      case 'diff': return this.diff(t.slice(2));
      case 'remote': return this.remote(t.slice(2));
      case 'fetch': return this.fetch();
      case 'pull': return this.pull();
      case 'push': return this.push();
      case 'reset': return this.reset(t.slice(2));
      case 'restore': return this.restore(t.slice(2));
      case 'clean': return this.clean(t.slice(2));
      default: return { error: true, text: `git: '${t[1] || ''}' is not supported yet. Try status, add, commit, branch, checkout, merge, log, diff, show, remote, fetch, pull, push, restore, reset, or clean.` };
    }
  }

  createFile(cmd, t) {
    const target = t[0] === 'touch' ? t[1] : cmd.match(/>\s*(\S+)/)?.[1];
    if (!target) return { error: true, text: `${t[0]} needs a file name.` };
    this.markWorking(target);
    return { text: `created ${target}` };
  }

  configCommand(t) {
    const key = t.at(-2);
    const value = t.at(-1);
    if (!key || !value || !t.includes('--global')) {
      return { text: this.configSummary() };
    }
    this.config[key] = value;
    return { text: `Set ${key} to ${value}` };
  }

  configSummary() {
    const name = this.config['user.name'] || 'no name';
    const email = this.config['user.email'] || 'no email';
    return `${name}, ${email}`;
  }

  clone(url) {
    if (!url) return { error: true, text: 'usage: git clone <url>' };
    this.initialized = true;
    this.remoteName = 'origin';
    this.remoteUrl = url;
    const id = shortHash();
    this.branches = { main: id };
    this.head = 'main';
    this.commits = [{ id, message: 'Initial remote commit', branch: 'main', parent: null, files: ['README.md'] }];
    this.staged = [];
    this.working = [];
    return { text: `Cloned ${url} into a local repository` };
  }

  needInit() {
    return !this.initialized ? { error: true, text: 'fatal: not a git repository (run: git init or git clone <url>)' } : null;
  }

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
    if (this.remoteName) s += `Your branch is tracking ${this.remoteName}/${this.head}.\n`;
    if (this.staged.length) s += `Changes to be committed:\n  ${this.staged.join('\n  ')}\n`;
    if (this.working.length) s += `Untracked/changed files:\n  ${this.working.join('\n  ')}\n`;
    if (!this.staged.length && !this.working.length) s += 'nothing to commit, working tree clean';
    return { text: s.trim() };
  }

  add(args) {
    const e = this.needInit(); if (e) return e;
    if (this.working.length === 0) return { text: 'Nothing to add.' };
    const staged = new Set(this.staged);
    if (args[0] === '.' || args.length === 0) {
      this.working.forEach((file) => staged.add(file));
      this.working = [];
    } else {
      args.forEach((file) => {
        const i = this.working.indexOf(file);
        if (i >= 0) {
          staged.add(file);
          this.working.splice(i, 1);
        }
      });
    }
    this.staged = Array.from(staged);
    return { text: this.staged.length ? 'Staged changes.' : 'No matching files to stage.' };
  }

  commit(cmd) {
    const e = this.needInit(); if (e) return e;
    const m = cmd.match(/-m\s+["']?(.+?)["']?$/);
    if (!m) return { error: true, text: 'Add a message: git commit -m "your message"' };
    if (this.staged.length === 0) return { error: true, text: 'nothing to commit (use git add first)' };
    const id = shortHash();
    const parent = this.branches[this.head];
    this.commits.push({ id, message: m[1], branch: this.head, parent, files: this.staged.slice() });
    this.branches[this.head] = id;
    const count = this.staged.length;
    this.staged = [];
    return { text: `[${this.head} ${id}] ${m[1]}\n${count} file${count === 1 ? '' : 's'} changed` };
  }

  branch(args) {
    const e = this.needInit(); if (e) return e;
    if (args[0] === '-d') {
      const name = args[1];
      if (!name) return { error: true, text: 'usage: git branch -d <branch-name>' };
      if (name === this.head) return { error: true, text: `error: cannot delete branch '${name}' checked out at HEAD` };
      if (!(name in this.branches)) return { error: true, text: `error: branch '${name}' not found.` };
      delete this.branches[name];
      return { text: `Deleted branch ${name}` };
    }
    const name = args[0];
    if (!name) return { text: Object.keys(this.branches).map((b) => (b === this.head ? '* ' : '  ') + b).join('\n') };
    if (name in this.branches) return { error: true, text: `fatal: a branch named '${name}' already exists` };
    this.branches[name] = this.branches[this.head];
    return { text: `Created branch ${name}` };
  }

  checkout(t) {
    const e = this.needInit(); if (e) return e;
    let name = t[2];
    if (t[2] === '-b') {
      name = t[3];
      if (!name) return { error: true, text: 'usage: git checkout -b <branch-name>' };
      this.branches[name] = this.branches[this.head];
    }
    return this.switchTo(name);
  }

  switch(t) {
    const e = this.needInit(); if (e) return e;
    let name = t[2];
    if (t[2] === '-c') {
      name = t[3];
      if (!name) return { error: true, text: 'usage: git switch -c <branch-name>' };
      this.branches[name] = this.branches[this.head];
    }
    return this.switchTo(name);
  }

  switchTo(name) {
    if (!name) return { error: true, text: 'missing branch name' };
    if (!(name in this.branches)) return { error: true, text: `error: pathspec '${name}' did not match any branch` };
    this.head = name;
    return { text: `Switched to branch '${name}'` };
  }

  merge(name) {
    const e = this.needInit(); if (e) return e;
    if (!name) return { error: true, text: 'usage: git merge <branch>' };
    if (!(name in this.branches)) return { error: true, text: `merge: ${name} - not something we can merge` };
    if (this.branches[name] === this.branches[this.head]) return { text: 'Already up to date.' };
    const id = shortHash();
    this.commits.push({ id, message: `Merge branch '${name}' into ${this.head}`, branch: this.head, parent: this.branches[this.head], merge: this.branches[name], files: [] });
    this.branches[this.head] = id;
    return { text: `Merged ${name} into ${this.head} (${id})` };
  }

  log(t) {
    const e = this.needInit(); if (e) return e;
    if (!this.commits.length) return { text: 'No commits yet.' };
    const followIndex = t.indexOf('--follow');
    const file = followIndex !== -1 ? t[followIndex + 1] : null;
    const commits = file ? this.commits.filter((c) => (c.files || []).includes(file)) : this.commits;
    if (!commits.length) return { text: `No commits found for ${file}.` };
    return { text: commits.slice().reverse().map((c) => `${c.id}  ${c.message}`).join('\n') };
  }

  show(ref) {
    const e = this.needInit(); if (e) return e;
    const commit = ref ? this.commits.find((c) => c.id.startsWith(ref)) : this.commits.at(-1);
    if (!commit) return { error: true, text: `fatal: ambiguous argument '${ref || 'HEAD'}': unknown revision` };
    return { text: `commit ${commit.id}\nBranch: ${commit.branch}\nMessage: ${commit.message}\nFiles:\n  ${(commit.files || []).join('\n  ') || '(merge commit)'}` };
  }

  diff(args) {
    const e = this.needInit(); if (e) return e;
    if (args.some((a) => a.includes('...'))) return { text: `Comparing ${args.join(' ')}\n(simulated) branch histories differ where commits are not shared.` };
    if (!this.working.length) return { text: 'No unstaged differences.' };
    return { text: this.working.map((file) => `diff --git a/${file} b/${file}\n+ simulated local change`).join('\n') };
  }

  remote(args) {
    const e = this.needInit(); if (e) return e;
    if (args[0] === '-v' || args.length === 0) {
      return { text: this.remoteName ? `${this.remoteName}\t${this.remoteUrl} (fetch)\n${this.remoteName}\t${this.remoteUrl} (push)` : 'No remotes configured.' };
    }
    if (args[0] === 'add') {
      const [, name, url] = args;
      if (!name || !url) return { error: true, text: 'usage: git remote add <name> <url>' };
      this.remoteName = name;
      this.remoteUrl = url;
      return { text: `Added remote ${name}` };
    }
    return { error: true, text: `git remote ${args[0]} is not simulated.` };
  }

  fetch() {
    const e = this.needInit(); if (e) return e;
    if (!this.remoteName) return { error: true, text: 'No remote configured. Try git remote add origin <url>.' };
    this.fetched = true;
    return { text: `Fetched history from ${this.remoteName}` };
  }

  pull() {
    const e = this.needInit(); if (e) return e;
    if (!this.remoteName) return { error: true, text: 'No remote configured. Try git remote add origin <url>.' };
    this.fetched = true;
    return { text: `Fetched ${this.remoteName}/${this.head} and merged it into ${this.head}.\nAlready up to date.` };
  }

  push() {
    const e = this.needInit(); if (e) return e;
    if (!this.remoteName) return { error: true, text: 'No remote configured. Try git remote add origin <url>.' };
    return { text: `Pushed ${this.head} to ${this.remoteName}/${this.head}` };
  }

  reset(args) {
    const e = this.needInit(); if (e) return e;
    const hard = args.includes('--hard');
    const ref = args.find((a) => !a.startsWith('-')) || 'HEAD';
    const target = ref === 'HEAD' ? this.branches[this.head] : this.commits.find((c) => c.id.startsWith(ref))?.id;
    if (!target && this.commits.length) return { error: true, text: `fatal: Could not parse object '${ref}'` };
    this.branches[this.head] = target || null;
    if (hard) {
      this.staged = [];
      this.working = [];
      return { text: `HEAD is now at ${target || '(empty)'}; staged and working changes cleared.` };
    }
    this.working = [...new Set([...this.working, ...this.staged, 'changes-from-reset'])];
    this.staged = [];
    return { text: `Reset to ${target || '(empty)'}; changes preserved in the working directory.` };
  }

  restore(args) {
    const e = this.needInit(); if (e) return e;
    const staged = args.includes('--staged');
    const files = args.filter((a) => !a.startsWith('-'));
    if (!files.length) return { error: true, text: `usage: git restore ${staged ? '--staged ' : ''}<file>` };
    for (const file of files) {
      if (staged) {
        const i = this.staged.indexOf(file);
        if (i >= 0) {
          this.staged.splice(i, 1);
          this.markWorking(file);
        }
      } else {
        this.working = this.working.filter((item) => item !== file);
      }
    }
    return { text: staged ? 'Unstaged file while keeping local changes.' : 'Discarded unstaged local changes.' };
  }

  clean(args) {
    const e = this.needInit(); if (e) return e;
    if (!args.join('').includes('f')) return { error: true, text: 'clean.requireForce defaults to true; use git clean -fd to remove untracked files.' };
    const removed = this.working.slice();
    this.working = [];
    return { text: removed.length ? `Removed untracked files:\n  ${removed.join('\n  ')}` : 'No untracked files to remove.' };
  }

  markWorking(file) {
    if (file && !this.working.includes(file) && !this.staged.includes(file)) this.working.push(file);
  }
}

function tokenize(line) {
  const out = [];
  let cur = '';
  let quote = null;
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) { out.push(cur); cur = ''; }
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}
