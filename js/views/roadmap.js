// roadmap.js — visual progression across tiers and modules.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, progressBar } from '../components/ui.js';
import { tiers, modules } from '../../data/modules.js';

export function renderRoadmap(navigate) {
  const s = store.get();
  const sections = tiers.map((tier) => {
    const tierModules = modules.filter((m) => m.tier === tier.id);
    const done = tierModules.filter((m) => isModuleDone(m, s)).length;
    return el('section', { class: 'tier' }, [
      el('div', { class: 'tier-head' }, [
        el('span', { class: 'tier-dot', style: { background: tier.color } }),
        el('div', {}, [
          el('h2', {}, tier.name),
          el('p', { class: 'muted small' }, tier.desc),
        ]),
        el('span', { class: 'tier-count' }, `${done}/${tierModules.length}`),
      ]),
      el('div', { class: 'module-track' }, tierModules.map((m) => moduleNode(m, s, tier, navigate))),
    ]);
  });

  return page('Learning Roadmap', 'Twelve modules take you from your first command to professional workflows.', sections);
}

function moduleNode(m, s, tier, navigate) {
  const done = isModuleDone(m, s);
  const lessonDone = m.lessons.filter((l) => s.completedLessons.includes(l.id)).length;
  const pct = (lessonDone / m.lessons.length) * 100;
  return el('button', {
    class: 'module-node' + (done ? ' done' : ''),
    onclick: () => navigate(`/module/${m.id}`),
    'aria-label': `Module ${m.id}: ${m.title}, ${lessonDone} of ${m.lessons.length} lessons complete`,
  }, [
    el('div', { class: 'module-badge', style: { '--tier': tier.color } }, done ? '✓' : m.icon),
    el('div', { class: 'module-info' }, [
      el('span', { class: 'module-kicker' }, `Module ${m.id}`),
      el('span', { class: 'module-name' }, m.title),
      el('span', { class: 'module-summary' }, m.summary),
      progressBar(pct, `${m.title} progress`),
    ]),
  ]);
}

function isModuleDone(m, s) {
  return m.lessons.every((l) => s.completedLessons.includes(l.id));
}
