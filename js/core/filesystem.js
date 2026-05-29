// filesystem.js — an in-memory virtual filesystem used by the terminal
// simulator, guided missions and the visual explorer. It models a Unix-like
// tree but is platform-agnostic; the shell layer maps platform commands onto
// these operations.

let _uid = 0;
const uid = () => `n${_uid++}`;

export class FSNode {
  constructor(name, type, parent = null, opts = {}) {
    this.id = uid();
    this.name = name;
    this.type = type; // 'dir' | 'file'
    this.parent = parent;
    this.children = type === 'dir' ? new Map() : null;
    this.content = type === 'file' ? '' : null;
    this.mode = opts.mode || (type === 'dir' ? '755' : '644');
    this.meta = opts.meta || {};
    this.created = Date.now();
  }

  get path() {
    const parts = [];
    let node = this;
    while (node && node.parent) {
      parts.unshift(node.name);
      node = node.parent;
    }
    return '/' + parts.join('/');
  }
}

export class FileSystem {
  constructor(seed) {
    this.root = new FSNode('', 'dir', null);
    this.root.name = '';
    this.home = this.mkdirp('/home/user').node;
    this.cwd = this.home;
    if (seed) this.seed(seed);
  }

  /** Build an initial tree from a nested object. */
  seed(tree, base = this.home) {
    for (const [name, value] of Object.entries(tree)) {
      if (name.startsWith('__')) continue;
      if (value && typeof value === 'object' && value.__file !== true) {
        const dir = this.ensureChildDir(base, name, { mode: value.__mode || value.mode || '755' });
        this.seed(value, dir);
      } else {
        const node = new FSNode(name, 'file', base, { mode: value?.mode || value?.__mode || '644' });
        node.content = typeof value === 'string' ? value : (value.content || '');
        node.meta = value?.meta || {};
        base.children.set(name, node);
      }
    }
  }

  ensureChildDir(parent, name, opts = {}) {
    if (parent.children.has(name)) return parent.children.get(name);
    const dir = new FSNode(name, 'dir', parent, opts);
    parent.children.set(name, dir);
    return dir;
  }

  /** Resolve a path string to a node, or null. Supports . .. ~ / and relative. */
  resolve(path, from = this.cwd) {
    if (path == null || path === '') return from;
    let node;
    let parts;
    if (path === '~' || path.startsWith('~/')) {
      node = this.home;
      parts = path.slice(1).split('/').filter(Boolean);
    } else if (path.startsWith('/')) {
      node = this.root;
      parts = path.split('/').filter(Boolean);
    } else {
      node = from;
      parts = path.split('/').filter(Boolean);
    }
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') {
        node = node.parent || node;
        continue;
      }
      if (node.type !== 'dir' || !node.children.has(part)) return null;
      node = node.children.get(part);
    }
    return node;
  }

  /** Resolve the parent directory of a path and the final segment name. */
  resolveParent(path, from = this.cwd) {
    const clean = path.replace(/\/+$/, '');
    const idx = clean.lastIndexOf('/');
    if (idx === -1) return { parent: from, name: clean };
    const dirPart = clean.slice(0, idx) || '/';
    const name = clean.slice(idx + 1);
    if (path.startsWith('~') && idx === 0) {
      return { parent: this.home, name: clean.slice(2) };
    }
    return { parent: this.resolve(dirPart, from), name };
  }

  mkdir(path, { recursive = false } = {}) {
    if (recursive) return this.mkdirp(path);
    const { parent, name } = this.resolveParent(path);
    if (!parent || parent.type !== 'dir') return { error: `cannot create directory '${path}': No such file or directory` };
    if (!this.canWrite(parent) || !this.canExecute(parent)) return { error: `cannot create directory '${path}': Permission denied` };
    if (!name) return { error: `cannot create directory '${path}': Invalid name` };
    if (parent.children.has(name)) return { error: `cannot create directory '${name}': File exists` };
    const dir = new FSNode(name, 'dir', parent);
    parent.children.set(name, dir);
    return { node: dir };
  }

  mkdirp(path) {
    let node = path.startsWith('/') ? this.root : (path.startsWith('~') ? this.home : this.cwd);
    const parts = path.replace(/^~/, '').split('/').filter(Boolean);
    for (const part of parts) {
      if (part === '.') continue;
      if (part === '..') { node = node.parent || node; continue; }
      if (!this.canWrite(node) || !this.canExecute(node)) return { error: `cannot create directory '${part}': Permission denied` };
      node = this.ensureChildDir(node, part);
    }
    return { node };
  }

  touch(path) {
    const { parent, name } = this.resolveParent(path);
    if (!parent || parent.type !== 'dir') return { error: `cannot touch '${path}': No such file or directory` };
    if (!this.canWrite(parent) || !this.canExecute(parent)) return { error: `cannot touch '${path}': Permission denied` };
    if (!name) return { error: `cannot touch '${path}': Invalid name` };
    if (parent.children.has(name)) {
      return { node: parent.children.get(name) }; // touch existing is a no-op success
    }
    const file = new FSNode(name, 'file', parent);
    parent.children.set(name, file);
    return { node: file };
  }

  writeFile(path, content) {
    const res = this.touch(path);
    if (res.error) return res;
    if (res.node.type !== 'file') return { error: `${path}: Is a directory` };
    if (!this.canWrite(res.node)) return { error: `${path}: Permission denied` };
    res.node.content = content;
    return { node: res.node };
  }

  rm(path, { recursive = false, force = false } = {}) {
    const node = this.resolve(path);
    if (!node) return force ? {} : { error: `cannot remove '${path}': No such file or directory` };
    if (node === this.root) return { error: `cannot remove root` };
    if (!this.canWrite(node.parent) || !this.canExecute(node.parent)) return { error: `cannot remove '${path}': Permission denied` };
    if (node.type === 'dir' && node.children.size > 0 && !recursive) {
      return { error: `cannot remove '${path}': Is a directory` };
    }
    node.parent.children.delete(node.name);
    if (this.cwd === node || this.isAncestor(node, this.cwd)) this.cwd = node.parent;
    return { removed: node };
  }

  isAncestor(ancestor, node) {
    let n = node;
    while (n) {
      if (n === ancestor) return true;
      n = n.parent;
    }
    return false;
  }

  cp(src, dest, { recursive = false } = {}) {
    const srcNode = this.resolve(src);
    if (!srcNode) return { error: `cannot stat '${src}': No such file or directory` };
    if (!this.canRead(srcNode)) return { error: `cannot open '${src}': Permission denied` };
    if (srcNode.type === 'dir' && !recursive) return { error: `-r not specified; omitting directory '${src}'` };
    let destNode = this.resolve(dest);
    let parent, name;
    if (destNode && destNode.type === 'dir') {
      parent = destNode; name = srcNode.name;
    } else {
      const rp = this.resolveParent(dest);
      parent = rp.parent; name = rp.name;
    }
    if (!parent) return { error: `cannot copy to '${dest}': No such file or directory` };
    if (!this.canWrite(parent) || !this.canExecute(parent)) return { error: `cannot copy to '${dest}': Permission denied` };
    const clone = this.cloneNode(srcNode, parent, name);
    parent.children.set(name, clone);
    return { node: clone };
  }

  cloneNode(node, parent, name) {
    const copy = new FSNode(name, node.type, parent, { mode: node.mode, meta: structuredClone(node.meta || {}) });
    if (node.type === 'file') {
      copy.content = node.content;
    } else {
      for (const [childName, child] of node.children) {
        copy.children.set(childName, this.cloneNode(child, copy, childName));
      }
    }
    return copy;
  }

  mv(src, dest) {
    const srcNode = this.resolve(src);
    if (!srcNode) return { error: `cannot stat '${src}': No such file or directory` };
    if (!this.canWrite(srcNode.parent) || !this.canExecute(srcNode.parent)) return { error: `cannot move '${src}': Permission denied` };
    let destNode = this.resolve(dest);
    let parent, name;
    if (destNode && destNode.type === 'dir') {
      parent = destNode; name = srcNode.name;
    } else {
      const rp = this.resolveParent(dest);
      parent = rp.parent; name = rp.name;
    }
    if (!parent) return { error: `cannot move to '${dest}': No such file or directory` };
    if (!this.canWrite(parent) || !this.canExecute(parent)) return { error: `cannot move to '${dest}': Permission denied` };
    srcNode.parent.children.delete(srcNode.name);
    srcNode.name = name;
    srcNode.parent = parent;
    parent.children.set(name, srcNode);
    return { node: srcNode };
  }

  cd(path) {
    const node = this.resolve(path);
    if (!node) return { error: `cd: no such file or directory: ${path}` };
    if (node.type !== 'dir') return { error: `cd: not a directory: ${path}` };
    if (!this.canExecute(node)) return { error: `cd: permission denied: ${path}` };
    this.cwd = node;
    return { node };
  }

  ls(path = '.') {
    const node = this.resolve(path);
    if (!node) return { error: `cannot access '${path}': No such file or directory` };
    if (!this.canRead(node)) return { error: `cannot open '${path}': Permission denied` };
    if (node.type === 'file') return { entries: [node] };
    if (!this.canExecute(node)) return { error: `cannot access '${path}': Permission denied` };
    return { entries: Array.from(node.children.values()) };
  }

  cat(path) {
    const node = this.resolve(path);
    if (!node) return { error: `${path}: No such file or directory` };
    if (node.type === 'dir') return { error: `${path}: Is a directory` };
    if (!this.canRead(node)) return { error: `${path}: Permission denied` };
    return { content: node.content };
  }

  chmod(path, mode) {
    const node = this.resolve(path);
    if (!node) return { error: `cannot access '${path}': No such file or directory` };
    if (!/^[0-7]{3,4}$/.test(String(mode))) return { error: `invalid mode '${mode}'` };
    node.mode = String(mode).slice(-3);
    return { node };
  }

  canRead(node) { return hasMode(node, 4); }
  canWrite(node) { return hasMode(node, 2); }
  canExecute(node) { return hasMode(node, 1); }

  /** Pretty short path for the prompt (~ for home). */
  promptPath() {
    const p = this.cwd.path;
    const homePath = this.home.path;
    if (p === homePath) return '~';
    if (p.startsWith(homePath + '/')) return '~' + p.slice(homePath.length);
    return p || '/';
  }

  /** Completion candidates for a partial path token. */
  completions(token) {
    const slash = token.lastIndexOf('/');
    const dirPart = slash === -1 ? '.' : (token.slice(0, slash) || '/');
    const prefix = slash === -1 ? token : token.slice(slash + 1);
    const dir = this.resolve(dirPart);
    if (!dir || dir.type !== 'dir') return [];
    return Array.from(dir.children.values())
      .filter((n) => (prefix.startsWith('.') || !n.name.startsWith('.')) && n.name.startsWith(prefix))
      .map((n) => {
        const base = slash === -1 ? '' : token.slice(0, slash + 1);
        return base + n.name + (n.type === 'dir' ? '/' : '');
      });
  }
}

function hasMode(node, bit) {
  if (!node) return false;
  const owner = Number(String(node.mode || '000').slice(-3)[0]);
  return (owner & bit) === bit;
}

/** A reasonable starter filesystem for the free-play simulator. */
export function defaultSeed() {
  return {
    Desktop: {},
    Documents: {
      'resume.txt': 'Jane Developer\nFrontend Engineer\n',
      notes: { 'todo.md': '- Learn the terminal\n- Build a project\n' },
      logs: {
        'system.log': '[info] boot complete\n[warn] disk almost full\n[error] permission denied: ./deploy.sh\n',
      },
    },
    Downloads: { 'installer.dmg': '' },
    projects: {
      'README.md': '# My Projects\n',
      webapp: {
        'README.md': '# Web App\n',
        '.env': { __file: true, content: 'API_KEY=local-demo\n', mode: '600' },
        logs: {
          'app.log': '[info] server started\n[error] failed to open config.json\n[info] retry scheduled\n',
        },
        scripts: {
          'deploy.sh': { __file: true, content: '#!/bin/sh\necho deploying\n', mode: '644' },
        },
        src: {
          'index.js': 'console.log("hello terminal");\n',
          components: { 'App.js': 'export function App() {}\n' },
        },
      },
    },
    '.config': { 'cli-academy.json': '{ "theme": "dark" }\n' },
    '.ssh': { __mode: '700', 'id_ed25519': { __file: true, content: 'PRIVATE KEY DEMO\n', mode: '600' } },
    '.zshrc': 'export PATH=$PATH:/usr/local/bin\n',
  };
}
