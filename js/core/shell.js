// shell.js — a small command interpreter on top of the virtual filesystem.
// It understands the core POSIX commands plus Windows (cmd) and PowerShell
// equivalents, returning structured output for the terminal UI to render.

import { FileSystem, defaultSeed } from './filesystem.js';

// Maps every recognised verb to a canonical command so mac/win/ps all work.
const ALIASES = {
  // navigation / listing
  ls: 'ls', dir: 'ls', 'get-childitem': 'ls', gci: 'ls', ll: 'ls',
  cd: 'cd', 'set-location': 'cd', sl: 'cd', 'chdir': 'cd',
  pwd: 'pwd', 'get-location': 'pwd', gl: 'pwd',
  // create
  mkdir: 'mkdir', md: 'mkdir', 'new-item': 'newitem',
  touch: 'touch',
  // read
  cat: 'cat', type: 'cat', 'get-content': 'cat', gc: 'cat', more: 'cat',
  // copy / move / remove
  cp: 'cp', copy: 'cp', 'copy-item': 'cp', cpi: 'cp',
  mv: 'mv', move: 'mv', 'move-item': 'mv', mi: 'mv', ren: 'mv', rename: 'mv',
  rm: 'rm', del: 'rm', erase: 'rm', 'remove-item': 'rm', ri: 'rm', rmdir: 'rm', rd: 'rm',
  // utility
  clear: 'clear', cls: 'clear',
  echo: 'echo', 'write-output': 'echo',
  grep: 'grep', findstr: 'grep', selectstring: 'grep', 'select-string': 'grep',
  wc: 'wc', sort: 'sort', head: 'head', tail: 'tail',
  chmod: 'chmod', attrib: 'attrib',
  git: 'git',
  help: 'help', man: 'man', whoami: 'whoami', date: 'date', tree: 'tree',
  history: 'history', code: 'code', open: 'open', start: 'open',
};

export class Shell {
  constructor({ os = 'mac', seed = defaultSeed(), user = 'user' } = {}) {
    this.os = os;
    this.user = user;
    this.host = 'cli-academy';
    this.fs = new FileSystem(seed);
    this.history = [];
    this.env = { USER: user, HOME: this.fs.home.path, SHELL: os === 'windows' ? 'cmd' : 'zsh' };
  }

  setOs(os) { this.os = os; }

  prompt() {
    if (this.os === 'windows') {
      const p = this.fs.cwd.path.replace(/\//g, '\\') || '\\';
      return `C:${p}>`;
    }
    return `${this.user}@${this.host} ${this.fs.promptPath()} %`;
  }

  /** Run a raw command line, supporting && chaining. */
  run(raw) {
    const line = raw.trim();
    if (line) this.history.push(line);
    if (!line) return { lines: [] };
    const chain = splitOutsideQuotes(line, '&&').map((s) => s.trim()).filter(Boolean);
    if (chain.length > 1) {
      const all = { lines: [] };
      for (const seg of chain) {
        const res = this.runPipeline(seg);
        if (res.cleared) {
          all.lines = [];
          all.cleared = true;
        } else {
          all.lines.push(...res.lines);
        }
        if (res.mistake) all.mistake = res.mistake;
        if (res.lines.some((l) => l.type === 'error')) break;
      }
      return all;
    }
    return this.runPipeline(line);
  }

  runPipeline(line) {
    const redirect = this.parseRedirect(line);
    const stages = splitOutsideQuotes(redirect.command, '|').map((s) => s.trim()).filter(Boolean);
    if (stages.length > 1) {
      let stdin = '';
      const all = { lines: [] };
      for (let i = 0; i < stages.length; i++) {
        const isLast = i === stages.length - 1;
        const res = this.runSingle(stages[i], { stdin, capture: !isLast || !!redirect.target, raw: stages[i] });
        if (res.cleared) return res;
        if (res.mistake) all.mistake = res.mistake;
        if (res.lines.some((l) => l.type === 'error')) {
          all.lines.push(...res.lines);
          return all;
        }
        stdin = res._stdout != null ? res._stdout : linesToText(res.lines);
        if (isLast) {
          if (redirect.target) {
            const write = this.writeRedirect(redirect, stdin);
            if (write.error) return write;
          } else {
            all.lines.push(...res.lines);
          }
        }
      }
      return all;
    }
    return this.runSingle(redirect.command, { redirect, raw: line });
  }

  runSingle(line, context = {}) {
    const tokens = tokenize(line);
    if (tokens.length === 0) return { lines: [] };

    const verb = tokens[0].toLowerCase();
    const canonical = ALIASES[verb];
    const args = tokens.slice(1);

    if (!canonical) {
      return this.err(this.notFound(verb), { category: 'command', command: verb });
    }

    const handler = this[`cmd_${canonical}`];
    const result = handler.call(this, args, { ...context, raw: context.raw || line });

    if (context.redirect?.target && result && !result.lines?.some((l) => l.type === 'error')) {
      return this.writeRedirect(context.redirect, result._stdout != null ? result._stdout : linesToText(result.lines));
    }
    return result || { lines: [] };
  }

  writeRedirect(redirect, stdout) {
    const existing = redirect.append ? this.fs.cat(redirect.target) : null;
    const content = redirect.append && !existing?.error
      ? (existing.content || '') + stdout + '\n'
      : stdout + '\n';
    const written = this.fs.writeFile(redirect.target, content);
    if (written.error) return this.err(`${redirect.target}: ${written.error}`, { category: 'permission' });
    return { lines: [] };
  }

  parseRedirect(line) {
    let quote = null;
    for (let i = line.length - 1; i >= 0; i--) {
      const ch = line[i];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        const append = line[i - 1] === '>';
        const opStart = append ? i - 1 : i;
        const target = line.slice(i + 1).trim();
        if (!target) return { command: line, append: false, target: null };
        return { command: line.slice(0, opStart).trim(), append, target };
      }
    }
    return { command: line, append: false, target: null };
  }

  ok(text = '', type = 'output') {
    const lines = text === '' ? [] : String(text).split('\n').map((t) => ({ text: t, type }));
    return { lines };
  }

  err(text, opts = {}) {
    const category = opts.category || inferCategory(text);
    const tip = opts.tip || tipFor(category, text);
    const lines = String(text).split('\n').map((t) => ({ text: t, type: 'error' }));
    if (tip) lines.push({ text: `Tip: ${tip}`, type: 'tip' });
    return {
      lines,
      mistake: {
        category,
        command: opts.command || '',
        message: String(text).split('\n')[0],
      },
    };
  }

  notFound(verb) {
    if (this.os === 'windows') {
      return `'${verb}' is not recognized as an internal or external command,\noperable program or batch file.`;
    }
    return `zsh: command not found: ${verb}`;
  }

  // ---- Command handlers ---------------------------------------------------

  cmd_pwd() {
    return this.ok(this.fs.cwd.path || '/');
  }

  cmd_cd(args) {
    const target = args.find((a) => !a.startsWith('-')) || '~';
    const res = this.fs.cd(target);
    if (res.error) return this.err(res.error);
    return { lines: [] };
  }

  cmd_ls(args) {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const showAll = flags.includes('a');
    const longFmt = flags.includes('l');
    const path = args.find((a) => !a.startsWith('-')) || '.';
    const res = this.fs.ls(path);
    if (res.error) return this.err(`ls: ${res.error}`);
    let entries = res.entries;
    if (!showAll) entries = entries.filter((n) => !n.name.startsWith('.'));
    entries.sort((a, b) => a.name.localeCompare(b.name));
    if (entries.length === 0) return { lines: [] };
    if (longFmt) {
      const lines = entries.map((n) => {
        const perm = modeString(n);
        const size = n.type === 'file' ? String(n.content.length).padStart(5) : '  160';
        return { text: `${perm}  1 ${this.user}  staff ${size} ${n.name}${n.type === 'dir' ? '/' : ''}`, type: n.type === 'dir' ? 'dir' : 'output' };
      });
      return { lines, _stdout: linesToText(lines) };
    }
    // Grid-ish single line with colored dirs.
    const lines = [{ text: '', type: 'output', parts: entries.map((n) => ({ text: n.name + (n.type === 'dir' ? '/' : ''), type: n.type === 'dir' ? 'dir' : 'file' })) }];
    return { lines, _stdout: entries.map((n) => n.name + (n.type === 'dir' ? '/' : '')).join('\n') };
  }

  cmd_mkdir(args) {
    const recursive = args.some((a) => a === '-p' || a.toLowerCase() === '-force');
    const names = args.filter((a) => !a.startsWith('-'));
    if (names.length === 0) return this.err('mkdir: missing operand');
    for (const name of names) {
      const res = this.fs.mkdir(name, { recursive });
      if (res.error) return this.err(`mkdir: ${res.error}`);
    }
    return { lines: [] };
  }

  cmd_newitem(args) {
    // PowerShell New-Item -ItemType Directory -Name foo  /  New-Item file.txt
    const lower = args.map((a) => a.toLowerCase());
    const isDir = lower.includes('directory') || lower.includes('-itemtype') && lower[lower.indexOf('-itemtype') + 1] === 'directory';
    const nameIdx = lower.indexOf('-name');
    const name = nameIdx !== -1 ? args[nameIdx + 1] : args.find((a) => !a.startsWith('-') && a.toLowerCase() !== 'directory' && a.toLowerCase() !== 'file');
    if (!name) return this.err('New-Item: missing -Name');
    const res = isDir ? this.fs.mkdir(name) : this.fs.touch(name);
    if (res.error) return this.err(res.error);
    return { lines: [] };
  }

  cmd_touch(args) {
    const names = args.filter((a) => !a.startsWith('-'));
    if (names.length === 0) return this.err('touch: missing file operand');
    for (const name of names) {
      const res = this.fs.touch(name);
      if (res.error) return this.err(`touch: ${res.error}`);
    }
    return { lines: [] };
  }

  cmd_cat(args, ctx = {}) {
    const path = args.find((a) => !a.startsWith('-'));
    if (!path) return { ...this.ok(ctx.stdin || ''), _stdout: ctx.stdin || '' };
    // `nul` is the Windows null device — `type nul > file` is the idiomatic way
    // to create an empty file on cmd. Treat it as empty output.
    if (path.toLowerCase() === 'nul') return { ...this.ok(''), _stdout: '' };
    const res = this.fs.cat(path);
    if (res.error) return this.err(`${this.os === 'windows' ? 'type' : 'cat'}: ${res.error}`);
    return { ...this.ok(res.content.replace(/\n$/, '')), _stdout: res.content.replace(/\n$/, '') };
  }

  cmd_cp(args) {
    const recursive = args.some((a) => /^-.*r/i.test(a) || a.toLowerCase() === '-recurse');
    const pos = args.filter((a) => !a.startsWith('-'));
    if (pos.length < 2) return this.err('cp: missing destination file operand');
    const res = this.fs.cp(pos[0], pos[1], { recursive });
    if (res.error) return this.err(`cp: ${res.error}`);
    return { lines: [] };
  }

  cmd_mv(args) {
    const pos = args.filter((a) => !a.startsWith('-'));
    if (pos.length < 2) return this.err('mv: missing destination file operand');
    const res = this.fs.mv(pos[0], pos[1]);
    if (res.error) return this.err(`mv: ${res.error}`);
    return { lines: [] };
  }

  cmd_rm(args) {
    const recursive = args.some((a) => /^-.*r/i.test(a) || a.toLowerCase() === '-recurse');
    const force = args.some((a) => /^-.*f/i.test(a) || a.toLowerCase() === '-force');
    const pos = args.filter((a) => !a.startsWith('-'));
    if (pos.length === 0) return this.err('rm: missing operand');
    for (const p of pos) {
      const res = this.fs.rm(p, { recursive, force });
      if (res.error) return this.err(`rm: ${res.error}`);
    }
    return { lines: [] };
  }

  cmd_clear() {
    return { lines: [], cleared: true };
  }

  cmd_echo(args) {
    const text = args.join(' ').replace(/^["']|["']$/g, '');
    return { ...this.ok(text), _stdout: text };
  }

  cmd_whoami() { return this.ok(this.user); }
  cmd_date() { return this.ok(new Date().toString()); }
  cmd_open() { return this.ok(''); }
  cmd_code() { return this.ok(''); }

  cmd_history() {
    return { lines: this.history.map((h, i) => ({ text: `${String(i + 1).padStart(4)}  ${h}`, type: 'output' })) };
  }

  cmd_grep(args, ctx = {}) {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const ignoreCase = flags.includes('i');
    const numbered = flags.includes('n');
    const pos = args.filter((a) => !a.startsWith('-'));
    const pattern = pos[0];
    if (!pattern) return this.err('grep: missing search pattern', { category: 'syntax' });
    const fileArgs = pos.slice(1);
    let input = ctx.stdin || '';
    if (fileArgs.length > 0) {
      const chunks = [];
      for (const file of fileArgs) {
        const res = this.fs.cat(file);
        if (res.error) return this.err(`grep: ${res.error}`);
        chunks.push(res.content);
      }
      input = chunks.join('\n');
    }
    const needle = ignoreCase ? pattern.toLowerCase() : pattern;
    const matched = input.split('\n').map((text, i) => ({ text, i }))
      .filter(({ text }) => (ignoreCase ? text.toLowerCase() : text).includes(needle))
      .map(({ text, i }) => numbered ? `${i + 1}:${text}` : text);
    return { ...this.ok(matched.join('\n')), _stdout: matched.join('\n') };
  }

  cmd_wc(args, ctx = {}) {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const pos = args.filter((a) => !a.startsWith('-'));
    let input = ctx.stdin || '';
    if (pos[0]) {
      const res = this.fs.cat(pos[0]);
      if (res.error) return this.err(`wc: ${res.error}`);
      input = res.content;
    }
    const lines = input === '' ? 0 : input.split('\n').filter((_, i, arr) => i < arr.length - 1 || arr[i] !== '').length;
    const words = input.trim() ? input.trim().split(/\s+/).length : 0;
    const bytes = input.length;
    let out;
    if (flags.includes('l')) out = String(lines);
    else if (flags.includes('w')) out = String(words);
    else if (flags.includes('c')) out = String(bytes);
    else out = `${String(lines).padStart(7)} ${String(words).padStart(7)} ${String(bytes).padStart(7)}`;
    return { ...this.ok(out), _stdout: out };
  }

  cmd_sort(args, ctx = {}) {
    const pos = args.filter((a) => !a.startsWith('-'));
    let input = ctx.stdin || '';
    if (pos[0]) {
      const res = this.fs.cat(pos[0]);
      if (res.error) return this.err(`sort: ${res.error}`);
      input = res.content;
    }
    const out = input.split('\n').filter(Boolean).sort((a, b) => a.localeCompare(b)).join('\n');
    return { ...this.ok(out), _stdout: out };
  }

  cmd_head(args, ctx = {}) {
    return this.takeLines(args, ctx, 'head');
  }

  cmd_tail(args, ctx = {}) {
    return this.takeLines(args, ctx, 'tail');
  }

  takeLines(args, ctx, command) {
    const nIndex = args.indexOf('-n');
    const count = nIndex !== -1 ? Number(args[nIndex + 1]) || 10 : 10;
    const pos = args.filter((a, i) => !a.startsWith('-') && i !== nIndex + 1);
    let input = ctx.stdin || '';
    if (pos[0]) {
      const res = this.fs.cat(pos[0]);
      if (res.error) return this.err(`${command}: ${res.error}`);
      input = res.content;
    }
    const lines = input.replace(/\n$/, '').split('\n');
    const out = (command === 'head' ? lines.slice(0, count) : lines.slice(-count)).join('\n');
    return { ...this.ok(out), _stdout: out };
  }

  cmd_chmod(args) {
    const [mode, path] = args.filter((a) => !a.startsWith('-'));
    if (!mode || !path) return this.err('chmod: usage: chmod <mode> <file>', { category: 'syntax' });
    const res = this.fs.chmod(path, mode);
    if (res.error) return this.err(`chmod: ${res.error}`, { category: res.error.includes('mode') ? 'syntax' : 'permission' });
    return { lines: [] };
  }

  cmd_attrib(args) {
    const path = args.find((a) => !a.startsWith('+') && !a.startsWith('-'));
    if (!path) return this.err('attrib: missing file name', { category: 'syntax' });
    const node = this.fs.resolve(path);
    if (!node) return this.err(`attrib: ${path}: No such file or directory`);
    return this.ok(`${node.name}  mode ${node.mode}`);
  }

  cmd_git(args) {
    const sub = (args[0] || '').toLowerCase();
    if (!sub) return this.err('git: missing subcommand', { category: 'git' });
    if (sub === 'init') {
      if (!this.fs.cwd.children.has('.git')) this.fs.mkdir('.git');
      this.fs.cwd.meta.git = { staged: [], commits: [] };
      return this.ok(`Initialized empty Git repository in ${this.fs.cwd.path}/.git/`);
    }

    const repo = this.findGitRepo();
    if (!repo) return this.err('fatal: not a git repository (or any of the parent directories): .git', { category: 'git' });
    const git = repo.meta.git || (repo.meta.git = { staged: [], commits: [] });

    if (sub === 'status') {
      const staged = git.staged || [];
      const lines = [
        'On branch main',
        staged.length ? 'Changes to be committed:' : 'No commits yet',
        ...staged.map((file) => `  new file:   ${file}`),
        staged.length ? '' : 'nothing added to commit but untracked files may be present',
      ].filter((line) => line !== '');
      return this.ok(lines.join('\n'));
    }

    if (sub === 'add') {
      const targets = args.slice(1).filter((a) => !a.startsWith('-'));
      if (targets.length === 0) return this.err('git add: missing pathspec', { category: 'git' });
      const staged = new Set(git.staged || []);
      for (const target of targets) {
        if (target === '.') {
          for (const child of this.fs.cwd.children.values()) {
            if (child.name !== '.git') staged.add(relativeFrom(repo, child));
          }
          continue;
        }
        const node = this.fs.resolve(target);
        if (!node) return this.err(`fatal: pathspec '${target}' did not match any files`, { category: 'path' });
        staged.add(relativeFrom(repo, node));
      }
      git.staged = Array.from(staged);
      return { lines: [] };
    }

    if (sub === 'commit') {
      const mIndex = args.indexOf('-m');
      const message = mIndex !== -1 ? args[mIndex + 1] : null;
      if (!message) return this.err('git commit: missing commit message. Try git commit -m "message"', { category: 'git' });
      if (!git.staged?.length) return this.err('nothing to commit, working tree clean', { category: 'git' });
      const hash = Math.random().toString(16).slice(2, 9);
      git.commits.unshift({ hash, message, files: git.staged.slice(), date: new Date().toISOString() });
      const count = git.staged.length;
      git.staged = [];
      return this.ok(`[main ${hash}] ${message}\n ${count} file${count === 1 ? '' : 's'} changed`);
    }

    if (sub === 'log') {
      if (!git.commits?.length) return this.ok('');
      return this.ok(git.commits.map((c) => `${c.hash} ${c.message}`).join('\n'));
    }

    return this.err(`git: '${sub}' is not simulated yet. Try init, status, add, commit, or log.`, { category: 'git' });
  }

  findGitRepo() {
    let node = this.fs.cwd;
    while (node) {
      if (node.children?.has('.git') || node.meta?.git) return node;
      node = node.parent;
    }
    return null;
  }

  cmd_tree(args) {
    const showAll = args.some((a) => a.includes('a'));
    const start = this.fs.resolve(args.find((a) => !a.startsWith('-')) || '.');
    if (!start) return this.err('tree: no such directory');
    const lines = [{ text: start === this.fs.cwd ? '.' : start.name, type: 'dir' }];
    const walk = (node, prefix) => {
      const kids = Array.from(node.children.values())
        .filter((k) => showAll || !k.name.startsWith('.'))
        .sort((a, b) => a.name.localeCompare(b.name));
      kids.forEach((k, i) => {
        const last = i === kids.length - 1;
        lines.push({ text: `${prefix}${last ? '└── ' : '├── '}${k.name}`, type: k.type === 'dir' ? 'dir' : 'output' });
        if (k.type === 'dir') walk(k, prefix + (last ? '    ' : '│   '));
      });
    };
    if (start.type === 'dir') walk(start, '');
    return { lines, _stdout: linesToText(lines) };
  }

  cmd_help() {
    const cmds = this.os === 'windows'
      ? 'dir cd cls copy move del mkdir type echo tree findstr git help'
      : 'ls cd pwd mkdir touch rm cp mv cat grep chmod git tree history help';
    return this.ok(`Available commands:\n  ${cmds}\nTry: mkdir project && cd project && touch index.html\nPipes work too: cat logs/app.log | grep error`);
  }

  cmd_man(args) {
    return this.ok(`No manual entry for ${args[0] || ''} — try 'help' or the Command Reference section.`);
  }

  /** Tab completion for the current input. */
  complete(input) {
    const tokens = tokenize(input);
    if (tokens.length <= 1 && !input.endsWith(' ')) {
      const partial = tokens[0] || '';
      const matches = Object.keys(ALIASES).filter((c) => c.startsWith(partial.toLowerCase()));
      return { matches, replace: partial, kind: 'command' };
    }
    const last = input.endsWith(' ') ? '' : tokens[tokens.length - 1];
    const matches = this.fs.completions(last);
    return { matches, replace: last, kind: 'path' };
  }
}

/** Split a command line into tokens, respecting simple quotes and &&. */
function tokenize(line) {
  const out = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ' ') {
      if (cur) { out.push(cur); cur = ''; }
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out;
}

function splitOutsideQuotes(line, delimiter) {
  const out = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line.slice(i, i + delimiter.length);
    if (quote) {
      if (ch === quote) quote = null;
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (next === delimiter) {
      out.push(cur);
      cur = '';
      i += delimiter.length - 1;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function linesToText(lines = []) {
  return lines.map((line) => {
    if (line.parts) return line.parts.map((p) => p.text).join('  ');
    return line.text || '';
  }).join('\n');
}

function modeString(node) {
  const bits = String(node.mode || (node.type === 'dir' ? '755' : '644')).slice(-3).padStart(3, '0');
  const groups = bits.split('').map((digit) => {
    const n = Number(digit);
    return `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
  }).join('');
  return (node.type === 'dir' ? 'd' : '-') + groups;
}

function inferCategory(text) {
  const msg = String(text).toLowerCase();
  if (msg.includes('command not found') || msg.includes('not recognized')) return 'command';
  if (msg.includes('permission denied')) return 'permission';
  if (msg.includes('no such file') || msg.includes('no such directory') || msg.includes('pathspec')) return 'path';
  if (msg.includes('missing') || msg.includes('usage') || msg.includes('invalid mode')) return 'syntax';
  if (msg.includes('not a git repository') || msg.startsWith('git') || msg.includes('nothing to commit')) return 'git';
  if (msg.includes('is a directory') || msg.includes('not a directory') || msg.includes('cannot remove')) return 'filesystem';
  return 'command';
}

function tipFor(category, text) {
  const msg = String(text).toLowerCase();
  if (category === 'command') return 'Check spelling, then run help to see simulated commands.';
  if (category === 'permission') return 'Run ls -l to inspect modes. chmod 755 file adds execute permission; chmod 644 file restores normal read/write.';
  if (category === 'path') return 'Run pwd to see where you are, then ls to confirm the exact folder or file name.';
  if (category === 'syntax') return 'Try the smallest version first, then add flags or quoted text one piece at a time.';
  if (category === 'git') return 'Git usually starts with git init, then git status, git add <file>, and git commit -m "message".';
  if (category === 'filesystem') {
    if (msg.includes('is a directory')) return 'Directories need directory commands. Use cd to enter, ls to inspect, or rm -r to remove intentionally.';
    return 'Use ls before moving, copying, or deleting so source and destination are clear.';
  }
  if (category === 'pipe') return 'Pipes send text left to right: command | grep word | wc -l.';
  return '';
}

function relativeFrom(root, node) {
  if (root === node) return '.';
  const parts = [];
  let current = node;
  while (current && current !== root) {
    parts.unshift(current.name);
    current = current.parent;
  }
  return parts.join('/') || node.name;
}

export { tokenize };
