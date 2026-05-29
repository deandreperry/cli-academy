// node.js (view) — Node.js Academy: explains node/npm/npx and package.json with
// an interactive simulated npm console.

import { el } from '../core/dom.js';
import { page, card, codeBlock, badge } from '../components/ui.js';

const CONCEPTS = [
  { name: 'node', tag: 'runtime', desc: 'Runs JavaScript files outside the browser.', ex: 'node app.js' },
  { name: 'npm', tag: 'package manager', desc: 'Installs packages and runs scripts. Ships with Node.', ex: 'npm install' },
  { name: 'npx', tag: 'runner', desc: 'Runs a package once without a global install.', ex: 'npx create-vite my-app' },
  { name: 'pnpm', tag: 'package manager', desc: 'A faster, disk-efficient alternative to npm.', ex: 'pnpm install' },
];

const PKG = {
  name: 'my-app',
  version: '1.0.0',
  scripts: { dev: 'vite', build: 'vite build', test: 'vitest' },
  dependencies: { react: '^18.2.0' },
  devDependencies: { vite: '^5.0.0', vitest: '^1.0.0' },
};

export function renderNode() {
  return page('🟢 Node.js Academy', 'Understand the JavaScript runtime and its tooling — node, npm, npx and package.json.', [
    el('div', { class: 'concept-grid' }, CONCEPTS.map((c) =>
      card([
        el('div', { class: 'detail-head' }, [el('code', { class: 'concept-name' }, c.name), badge(c.tag)]),
        el('p', {}, c.desc),
        codeBlock(c.ex),
      ], { class: 'concept-card' })
    )),
    card([
      el('h3', {}, 'Anatomy of package.json'),
      el('p', { class: 'muted' }, 'Every Node project has one. Hover the parts to learn what they do.'),
      annotatedPackageJson(),
    ]),
    card([
      el('h3', {}, 'Try npm (simulated)'),
      el('p', { class: 'muted' }, 'A pretend npm so you can see typical output safely.'),
      npmConsole(),
    ]),
  ]);
}

function annotatedPackageJson() {
  const notes = {
    name: 'The package’s name.',
    version: 'Semantic version (major.minor.patch).',
    scripts: 'Shortcuts you run with `npm run <name>`.',
    dependencies: 'Packages needed to RUN the app.',
    devDependencies: 'Packages needed only while DEVELOPING (tests, bundlers).',
  };
  const wrap = el('div', { class: 'pkg-json' });
  const note = el('div', { class: 'pkg-note muted' }, 'Hover a key →');
  const pre = el('pre', { class: 'pkg-pre' });
  pre.append(document.createTextNode('{\n'));
  Object.entries(PKG).forEach(([k, v], i, arr) => {
    const keySpan = el('span', { class: 'pkg-key', tabindex: '0',
      onmouseenter: () => { note.textContent = notes[k] || ''; },
      onfocus: () => { note.textContent = notes[k] || ''; },
    }, `  "${k}"`);
    pre.append(keySpan);
    pre.append(document.createTextNode(`: ${JSON.stringify(v)}${i < arr.length - 1 ? ',' : ''}\n`));
  });
  pre.append(document.createTextNode('}'));
  wrap.append(pre, note);
  return wrap;
}

function npmConsole() {
  const out = el('div', { class: 'git-console', role: 'log', 'aria-live': 'polite' });
  const responses = {
    'npm install': 'added 312 packages, and audited 313 packages in 4s\nfound 0 vulnerabilities',
    'npm run dev': '> my-app@1.0.0 dev\n> vite\n\n  VITE ready in 312 ms\n  ➜  Local:   http://localhost:5173/',
    'npm run build': '> vite build\n✓ 34 modules transformed.\ndist/index.html  0.46 kB\n✓ built in 1.2s',
    'npm run test': '> vitest\n✓ src/app.test.js (3)\nTest Files  1 passed (1)',
    'node app.js': 'Hello from Node.js 👋',
    'npm -v': '10.2.4',
    'node -v': 'v20.11.0',
  };
  function run(cmd) {
    out.append(el('div', { class: 'gc-line gc-in' }, '$ ' + cmd));
    const r = responses[cmd] || `npm: unknown demo command. Try one of the buttons below.`;
    r.split('\n').forEach((l) => out.append(el('div', { class: 'gc-line gc-out' }, l)));
    out.scrollTop = out.scrollHeight;
  }
  const input = el('input', { class: 'field', placeholder: 'npm run dev', 'aria-label': 'npm command',
    onkeydown: (e) => { if (e.key === 'Enter') { run(e.target.value); e.target.value = ''; } } });
  const quick = el('div', { class: 'git-quick' }, Object.keys(responses).map((c) =>
    el('button', { class: 'chip', onclick: () => run(c) }, c)
  ));
  return el('div', {}, [out, input, quick]);
}
