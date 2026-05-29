// progress.js — progress dashboard: XP/level, streak, completion, badges and
// a reset option.

import { el } from '../core/dom.js';
import { store, levelFromXp } from '../core/store.js';
import { page, card, statTile, progressBar, button } from '../components/ui.js';
import { modules, allLessons } from '../../data/modules.js';
import { badges } from '../../data/badges.js';
import { missions } from '../../data/missions.js';
import { errors } from '../../data/errors.js';

export function renderProgress(navigate) {
  const s = store.get();
  const lvl = levelFromXp(s.xp);
  const totalLessons = allLessons().length;

  const stats = el('div', { class: 'stat-row' }, [
    statTile(s.xp, 'Total XP', '✨'),
    statTile(`Lvl ${lvl.level}`, 'Skill level', '🎚️'),
    statTile(s.streak.count, 'Day streak', '🔥'),
    statTile(`${s.badges.length}/${badges.length}`, 'Badges', '🏅'),
  ]);

  const breakdown = card([
    el('h3', {}, 'Completion'),
    progressRow('Lessons', s.completedLessons.length, totalLessons),
    progressRow('Modules', s.completedModules.length, modules.length),
    progressRow('Missions', s.completedMissions.length, missions.length),
    progressRow('Troubleshooting labs', s.errorsSolved.length, errors.length),
    s.certification
      ? el('p', { class: 'cert-note ok' }, `🏆 Certified at ${s.certification.score}% on ${new Date(s.certification.date).toLocaleDateString()}`)
      : el('p', { class: 'muted' }, 'Certification not yet earned.'),
  ]);

  const badgeGrid = el('div', { class: 'badge-grid' }, badges.map((b) => {
    const earned = s.badges.includes(b.id);
    return el('div', { class: 'badge-tile' + (earned ? ' earned' : ' locked'), title: b.desc }, [
      el('span', { class: 'badge-icon', 'aria-hidden': 'true' }, earned ? b.icon : '🔒'),
      el('span', { class: 'badge-name' }, b.name),
      el('span', { class: 'badge-desc' }, b.desc),
    ]);
  }));

  const dangerZone = card([
    el('h3', {}, 'Preferences & data'),
    el('div', { class: 'split-between wrap' }, [
      el('span', { class: 'muted' }, `Platform: ${s.os} · Profile: ${s.userType}`),
      el('div', { class: 'btn-row' }, [
        button('Change platform / profile', () => { store.set({ onboarded: false }); location.hash = '/'; location.reload(); }),
        button('Reset all progress', () => {
          if (confirm('This will erase all XP, badges and progress. Continue?')) { store.reset(); location.reload(); }
        }, { variant: 'danger' }),
      ]),
    ]),
  ]);

  return page('Your Progress', 'Track XP, streaks, completion and achievements. Everything is saved on this device.', [
    stats,
    el('div', { class: 'two-col' }, [breakdown, card([el('h3', {}, 'Level progress'), el('div', { class: 'level-block' }, [
      el('div', { class: 'level-ring big', 'aria-hidden': 'true' }, [el('span', { class: 'level-num' }, String(lvl.level))]),
      el('div', { style: { flex: '1' } }, [
        progressBar((lvl.currentInLevel / lvl.neededForNext) * 100, 'XP progress'),
        el('p', { class: 'muted small' }, `${lvl.currentInLevel} / ${lvl.neededForNext} XP to level ${lvl.level + 1}`),
      ]),
    ])])]),
    el('h2', { class: 'section-heading' }, 'Achievements'),
    badgeGrid,
    dangerZone,
  ]);
}

function progressRow(label, done, total) {
  const pct = total ? (done / total) * 100 : 0;
  return el('div', { class: 'prow' }, [
    el('div', { class: 'split-between' }, [el('span', {}, label), el('span', { class: 'muted small' }, `${done}/${total}`)]),
    progressBar(pct, label),
  ]);
}
