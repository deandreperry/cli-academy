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
    if (line.includes('&&')) {
      const segments = line.split('&&').map((s) => s.trim()).filter(Boolean);
      let all = { lines: [] };
      for (const seg of segments) {
        const res = this.runSingle(seg);
        if (res.cleared) all = { lines: [], cleared: true };
        else all.lines.push(...res.lines);
        if (res.lines.some((l) => l.type === 'error')) break;
      }
      return all;
    }
    return this.runSingle(line);
  }

  runSingle(line) {
    // Handle output redirection: echo "x" > file
    const redirect = this.parseRedirect(line);
    const tokens = tokenize(redirect.command);
    if (tokens.length === 0) return { lines: [] };

    const verb = tokens[0].toLowerCase();
    const canonical = ALIASES[verb];
    const args = tokens.slice(1);

    if (!canonical) {
      return this.err(this.notFound(verb));
    }

    const handler = this[`cmd_${canonical}`];
    const result = handler.call(this, args, { redirect, raw: line });

    if (redirect.target && result && result._stdout != null) {
      const content = redirect.append
        ? (this.fs.cat(redirect.target).content || '') + result._stdout + '\n'
        : result._stdout + '\n';
      this.fs.writeFile(redirect.target, content);
      return { lines: [] };
    }
    return result || { lines: [] };
  }

  parseRedirect(line) {
    const m = line.match(/^(.*?)\s*(>>|>)\s*(\S+)\s*$/);
    if (m) return { command: m[1], append: m[2] === '>>', target: m[3] };
    return { command: line, append: false, target: null };
  }

  ok(text = '', type = 'output') {
    const lines = text === '' ? [] : String(text).split('\n').map((t) => ({ text: t, type }));
    return { lines };
  }

  err(text) {
    return { lines: String(text).split('\n').map((t) => ({ text: t, type: 'error' })) };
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
        const perm = n.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--';
        const size = n.type === 'file' ? String(n.content.length).padStart(5) : '  160';
        return { text: `${perm}  1 ${this.user}  staff ${size} ${n.name}${n.type === 'dir' ? '/' : ''}`, type: n.type === 'dir' ? 'dir' : 'output' };
      });
      return { lines };
    }
    // Grid-ish single line with colored dirs.
    const lines = [{ text: '', type: 'output', parts: entries.map((n) => ({ text: n.name + (n.type === 'dir' ? '/' : ''), type: n.type === 'dir' ? 'dir' : 'file' })) }];
    return { lines };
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

  cmd_cat(args) {
    const path = args.find((a) => !a.startsWith('-'));
    if (!path) return { lines: [] };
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

  cmd_tree(args) {
    const start = this.fs.resolve(args.find((a) => !a.startsWith('-')) || '.');
    if (!start) return this.err('tree: no such directory');
    const lines = [{ text: start === this.fs.cwd ? '.' : start.name, type: 'dir' }];
    const walk = (node, prefix) => {
      const kids = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
      kids.forEach((k, i) => {
        const last = i === kids.length - 1;
        lines.push({ text: `${prefix}${last ? '└── ' : '├── '}${k.name}`, type: k.type === 'dir' ? 'dir' : 'output' });
        if (k.type === 'dir') walk(k, prefix + (last ? '    ' : '│   '));
      });
    };
    if (start.type === 'dir') walk(start, '');
    return { lines };
  }

  cmd_help() {
    const cmds = this.os === 'windows'
      ? 'dir cd cls copy move del mkdir type echo tree help'
      : 'ls cd pwd mkdir touch rm cp mv cat clear echo tree history help';
    return this.ok(`Available commands:\n  ${cmds}\nTry: mkdir project && cd project && touch index.html`);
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

export { tokenize };
