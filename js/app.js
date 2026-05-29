// app.js — application entry point. Wires up the shell layout, router, theme &
// accessibility controls, the global search palette, and all routes.

import { el, qs } from './core/dom.js';
import { store } from './core/store.js';
import { Router } from './core/router.js';
import { initPalette, open as openPalette } from './components/palette.js';
import { checkBadges } from './core/gamify.js';

import { renderOnboarding } from './views/onboarding.js';
import { renderDashboard } from './views/dashboard.js';
import { renderRoadmap } from './views/roadmap.js';
import { renderModule } from './views/module.js';
import { renderLesson } from './views/lesson.js';
import { renderQuiz } from './views/quiz.js';
import { renderSimulator } from './views/simulator.js';
import { renderExplorer } from './views/explorer.js';
import { renderMissions, renderMissionRunner } from './views/missions.js';
import { renderReference } from './views/reference.js';
import { renderGlossary } from './views/glossary.js';
import { renderShortcuts } from './views/shortcuts.js';
import { renderTroubleshooting } from './views/troubleshooting.js';
import { renderWorkflows } from './views/workflows.js';
import { renderGit } from './views/git.js';
import { renderNode } from './views/node.js';
import { renderBattles } from './views/battles.js';
import { renderProgress } from './views/progress.js';
import { renderCertification } from './views/certification.js';

const NAV = [
  { group: 'Learn', items: [
    { route: '/', label: 'Home', icon: '🏠' },
    { route: '/roadmap', label: 'Roadmap', icon: '🗺️' },
    { route: '/missions', label: 'Missions', icon: '🎯' },
    { route: '/battles', label: 'Battles', icon: '🎮' },
  ]},
  { group: 'Practice', items: [
    { route: '/simulator', label: 'Simulator', icon: '⌨️' },
    { route: '/explorer', label: 'Explorer', icon: '🌳' },
    { route: '/git', label: 'Git Academy', icon: '🌿' },
    { route: '/node', label: 'Node.js', icon: '🟢' },
    { route: '/shortcuts', label: 'Shortcuts', icon: '⚡' },
  ]},
  { group: 'Reference', items: [
    { route: '/reference', label: 'Commands', icon: '📖' },
    { route: '/glossary', label: 'Terminology', icon: '📚' },
    { route: '/troubleshooting', label: 'Troubleshooting', icon: '🩺' },
    { route: '/workflows', label: 'Workflows', icon: '🔧' },
  ]},
  { group: 'You', items: [
    { route: '/progress', label: 'Progress', icon: '📊' },
    { route: '/certification', label: 'Certification', icon: '🏆' },
  ]},
];

const THEMES = [
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'developer', label: 'Developer' },
  { id: 'green', label: 'Terminal Green' },
  { id: 'amber', label: 'Terminal Amber' },
];

const OS_LABELS = { mac: 'macOS', windows: 'Windows', linux: 'Linux' };

let router;

function navigate(path) { router.navigate(path); }

function boot() {
  applyPrefs();
  registerServiceWorker();
  const root = qs('#app');

  if (!store.get().onboarded) {
    root.replaceChildren(renderOnboarding(() => boot()));
    return;
  }

  root.replaceChildren(buildShell());
  router = new Router(qs('#outlet'));
  registerRoutes();
  initPalette(navigate);
  router.afterRender = (ctx) => highlightNav(ctx.path);
  router.resolve();
  checkBadges();
}

function buildShell() {
  const sidebar = el('aside', { class: 'sidebar', 'aria-label': 'Main navigation' }, [
    el('a', { class: 'brand', href: '#/', 'aria-label': 'CLI Academy home' }, [
      el('span', { class: 'logo-mark', 'aria-hidden': 'true' }, '▌_'),
      el('span', { class: 'logo-text' }, 'CLI Academy'),
    ]),
    el('nav', { class: 'nav' }, NAV.map((g) =>
      el('div', { class: 'nav-group' }, [
        el('p', { class: 'nav-group-label' }, g.group),
        ...g.items.map((it) => el('a', {
          class: 'nav-link', href: '#' + it.route, dataset: { route: it.route },
        }, [el('span', { class: 'nav-icon', 'aria-hidden': 'true' }, it.icon), el('span', {}, it.label)])),
      ])
    )),
  ]);

  const topbar = el('header', { class: 'topbar' }, [
    el('button', { class: 'icon-btn menu-btn', 'aria-label': 'Toggle navigation', onclick: () => document.body.classList.toggle('nav-open') }, '☰'),
    el('button', { class: 'search-trigger', onclick: openPalette, 'aria-label': 'Open search' }, [
      el('span', { 'aria-hidden': 'true' }, '🔎'),
      el('span', { class: 'search-trigger-text' }, 'Search everything…'),
      el('kbd', {}, navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl K'),
    ]),
    el('div', { class: 'topbar-right' }, [osSwitcher(), themeSwitcher(), streakChip()]),
  ]);

  const main = el('main', { class: 'main' }, [topbar, el('div', { id: 'outlet', class: 'outlet' })]);

  return el('div', { class: 'app-shell' }, [
    el('a', { class: 'skip-link', href: '#outlet' }, 'Skip to content'),
    sidebar,
    el('div', { class: 'scrim', onclick: () => document.body.classList.remove('nav-open') }),
    main,
  ]);
}

function osSwitcher() {
  const sel = el('select', { class: 'mini-select', 'aria-label': 'Operating system', onchange: (e) => {
    store.set({ os: e.target.value });
  } }, Object.entries(OS_LABELS).map(([id, label]) =>
    el('option', { value: id, ...(store.get().os === id ? { selected: true } : {}) }, label)
  ));
  return el('label', { class: 'mini-control' }, [el('span', { class: 'sr-only' }, 'OS'), sel]);
}

function themeSwitcher() {
  const sel = el('select', { class: 'mini-select', 'aria-label': 'Theme', onchange: (e) => {
    store.set({ theme: e.target.value }); applyPrefs();
  } }, THEMES.map((t) =>
    el('option', { value: t.id, ...(store.get().theme === t.id ? { selected: true } : {}) }, t.label)
  ));
  return el('label', { class: 'mini-control' }, [el('span', { class: 'sr-only' }, 'Theme'), sel]);
}

function streakChip() {
  return el('span', { class: 'streak-chip', title: 'Daily streak' }, [
    el('span', { 'aria-hidden': 'true' }, '🔥'), el('span', {}, String(store.get().streak.count)),
  ]);
}

function highlightNav(path) {
  const base = '/' + (path.split('/')[1] || '');
  document.querySelectorAll('.nav-link').forEach((a) => {
    const r = a.dataset.route;
    const match = r === '/' ? path === '/' : base === r;
    a.classList.toggle('active', match);
    if (match) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.classList.remove('nav-open');
}

function applyPrefs() {
  const s = store.get();
  document.documentElement.dataset.theme = s.theme;
  document.documentElement.classList.toggle('reduced-motion', s.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('high-contrast', s.highContrast);
}

function registerRoutes() {
  router
    .add('/', () => renderDashboard(navigate))
    .add('/roadmap', () => renderRoadmap(navigate))
    .add('/module/:id', (p) => renderModule(navigate, p))
    .add('/lesson/:id', (p) => renderLesson(navigate, p))
    .add('/quiz/:id', (p) => renderQuiz(navigate, p))
    .add('/simulator', () => renderSimulator())
    .add('/explorer', () => renderExplorer())
    .add('/missions', () => renderMissions(navigate))
    .add('/mission/:id', (p) => renderMissionRunner(navigate, p))
    .add('/reference', () => renderReference())
    .add('/glossary', () => renderGlossary(navigate))
    .add('/shortcuts', () => renderShortcuts())
    .add('/troubleshooting', () => renderTroubleshooting())
    .add('/workflows', () => renderWorkflows())
    .add('/git', () => renderGit())
    .add('/node', () => renderNode())
    .add('/battles', () => renderBattles())
    .add('/progress', () => renderProgress(navigate))
    .add('/certification', () => renderCertification(navigate))
    .setNotFound(() => renderDashboard(navigate));
}

// React to OS changes elsewhere by keeping the select in sync is handled on
// re-render; we just re-resolve nothing here. Boot the app.
window.addEventListener('DOMContentLoaded', boot);

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').catch((err) => {
    console.warn('Service worker registration failed', err);
  });
}
