// dashboard.js — the home view: greeting, key stats, continue learning,
// quick links to major sections.

import { el } from '../core/dom.js';
import { store, levelFromXp } from '../core/store.js';
import { page, card, statTile, progressBar, button } from '../components/ui.js';
import { modules, allLessons } from '../../data/modules.js';
import { badges } from '../../data/badges.js';
import { getReviewRecommendations, getWeakAreas } from '../core/adaptive.js';

const SECTIONS = [
  { route: '/roadmap', icon: '🗺️', title: 'Learning Roadmap', desc: '12 modules from zero to pro.' },
  { route: '/simulator', icon: '⌨️', title: 'Terminal Simulator', desc: 'A safe sandbox to practice.' },
  { route: '/missions', icon: '🎯', title: 'Guided Missions', desc: 'Real-world step-by-step challenges.' },
  { route: '/explorer', icon: '🌳', title: 'Filesystem Explorer', desc: 'See the tree update as you type.' },
  { route: '/reference', icon: '📖', title: 'Command Reference', desc: 'Every command, every platform.' },
  { route: '/glossary', icon: '📚', title: 'Terminology', desc: 'Plain-English definitions.' },
  { route: '/troubleshooting', icon: '🩺', title: 'Troubleshooting Lab', desc: 'Fix real terminal errors.' },
  { route: '/shortcuts', icon: '⚡', title: 'Shortcut Academy', desc: 'Practice key combos.' },
  { route: '/git', icon: '🌿', title: 'Git Academy', desc: 'Visualise commits & branches.' },
  { route: '/node', icon: '🟢', title: 'Node.js Academy', desc: 'node, npm, npx, package.json.' },
  { route: '/workflows', icon: '🔧', title: 'Developer Workflows', desc: 'How pros actually work.' },
  { route: '/battles', icon: '🎮', title: 'Command Battles', desc: 'Speed & debugging challenges.' },
  { route: '/certification', icon: '🏆', title: 'Certification', desc: 'Earn your CLI Academy cert.' },
];

export function renderDashboard(navigate) {
  const s = store.get();
  const lvl = levelFromXp(s.xp);
  const totalLessons = allLessons().length;
  const completion = Math.round((s.completedLessons.length / totalLessons) * 100);

  const hero = card([
    el('div', { class: 'hero' }, [
      el('div', {}, [
        el('p', { class: 'hero-eyebrow' }, greeting() + ' 👋'),
        el('h1', { class: 'hero-title', tabindex: '-1' }, 'Welcome back to CLI Academy'),
        el('p', { class: 'hero-sub' }, 'Type with confidence. Pick up where you left off, or jump into the sandbox.'),
        el('div', { class: 'hero-actions' }, [
          button('Continue learning', () => navigate(continueRoute()), { variant: 'primary' }),
          button('Open the terminal sandbox', () => navigate('/simulator')),
        ]),
      ]),
      el('div', { class: 'hero-level' }, [
        el('div', { class: 'level-ring', 'aria-hidden': 'true' }, [
          el('span', { class: 'level-num' }, String(lvl.level)),
          el('span', { class: 'level-cap' }, 'LEVEL'),
        ]),
        el('div', { class: 'level-xp' }, [
          progressBar((lvl.currentInLevel / lvl.neededForNext) * 100, 'XP to next level'),
          el('span', { class: 'muted small' }, `${lvl.currentInLevel} / ${lvl.neededForNext} XP to level ${lvl.level + 1}`),
        ]),
      ]),
    ]),
  ], { class: 'hero-card' });

  const stats = el('div', { class: 'stat-row' }, [
    statTile(s.xp, 'Total XP', '✨'),
    statTile(s.streak.count, 'Day streak', '🔥'),
    statTile(`${completion}%`, 'Course complete', '📈'),
    statTile(`${s.badges.length}/${badges.length}`, 'Badges', '🏅'),
  ]);

  const grid = el('div', { class: 'section-grid' }, SECTIONS.map((sec) =>
    el('button', { class: 'section-tile', onclick: () => navigate(sec.route) }, [
      el('span', { class: 'section-icon', 'aria-hidden': 'true' }, sec.icon),
      el('span', { class: 'section-title' }, sec.title),
      el('span', { class: 'section-desc' }, sec.desc),
    ])
  ));

  const weakAreas = getWeakAreas(s, 3);
  const recommendations = getReviewRecommendations(s, 3);
  const reviewQueue = card([
    el('div', { class: 'split-between wrap' }, [
      el('div', {}, [
        el('h2', { class: 'section-heading compact' }, 'Review queue'),
        el('p', { class: 'muted small' }, weakAreas.length
          ? 'Based on recent terminal mistakes and hint usage on this device.'
          : 'A short practice path will appear here as you use the simulator.'),
      ]),
      button('Open missions', () => navigate('/missions')),
    ]),
    el('div', { class: 'review-list' }, recommendations.map(({ area, mission, replay }) =>
      el('button', { class: 'review-row', onclick: () => navigate(`/mission/${mission.id}`) }, [
        el('span', { class: 'review-area' }, area.label),
        el('span', { class: 'review-title' }, `${mission.icon} ${mission.title}`),
        el('span', { class: 'muted small' }, replay ? 'Replay for fluency' : area.tip),
      ])
    )),
  ], { class: 'review-card' });

  return page(null, null, [
    hero,
    stats,
    reviewQueue,
    el('h2', { class: 'section-heading' }, 'Explore'),
    grid,
  ]);
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function continueRoute() {
  const s = store.get();
  for (const m of modules) {
    for (const l of m.lessons) {
      if (!s.completedLessons.includes(l.id)) return `/lesson/${l.id}`;
    }
  }
  return '/roadmap';
}
