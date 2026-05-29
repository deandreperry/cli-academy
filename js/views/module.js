// module.js — module detail page listing lessons and a module quiz entry.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, progressBar } from '../components/ui.js';
import { getModule, tiers } from '../../data/modules.js';

export function renderModule(navigate, params) {
  const m = getModule(params.id);
  if (!m) return page('Module not found', 'Try the roadmap instead.', [button('Back to roadmap', () => navigate('/roadmap'))]);
  const s = store.get();
  const tier = tiers.find((t) => t.id === m.tier);
  const lessonDone = m.lessons.filter((l) => s.completedLessons.includes(l.id)).length;
  const pct = (lessonDone / m.lessons.length) * 100;

  const lessonList = el('div', { class: 'lesson-list' }, m.lessons.map((l, i) => {
    const done = s.completedLessons.includes(l.id);
    const locked = i > 0 && !s.completedLessons.includes(m.lessons[i - 1].id);
    return el('button', {
      class: 'lesson-row' + (done ? ' done' : '') + (locked ? ' locked' : ''),
      onclick: () => navigate(`/lesson/${l.id}`),
      'aria-label': `${l.title}${done ? ', completed' : locked ? ', locked' : ''}`,
    }, [
      el('span', { class: 'lesson-check', 'aria-hidden': 'true' }, done ? '✓' : locked ? '🔒' : String(i + 1)),
      el('span', { class: 'lesson-row-title' }, l.title),
      el('span', { class: 'lesson-row-meta' }, `${l.blocks.length} steps`),
    ]);
  }));

  return page(`${m.icon} ${m.title}`, m.summary, [
    el('div', { class: 'breadcrumb' }, [
      el('a', { href: '#/roadmap' }, '← Roadmap'),
      el('span', { class: 'pill', style: { background: tier.color + '22', color: tier.color } }, tier.name),
    ]),
    card([
      el('div', { class: 'split-between' }, [
        el('strong', {}, `${lessonDone} / ${m.lessons.length} lessons complete`),
        el('span', { class: 'muted small' }, `${Math.round(pct)}%`),
      ]),
      progressBar(pct, 'Module progress'),
    ]),
    el('h2', { class: 'section-heading' }, 'Lessons'),
    lessonList,
    m.lessons.length > 0 && card([
      el('h3', {}, '🧪 Module Quiz'),
      el('p', { class: 'muted' }, 'Test what you learned to earn bonus XP and mark this module complete.'),
      button('Start quiz', () => navigate(`/quiz/${m.id}`), { variant: 'primary' }),
    ]),
  ]);
}
