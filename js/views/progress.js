// progress.js — progress dashboard: XP/level, streak, completion, badges and
// a reset option.

import { el } from '../core/dom.js';
import { store, levelFromXp } from '../core/store.js';
import { page, card, statTile, progressBar, button, toast } from '../components/ui.js';
import { modules, allLessons } from '../../data/modules.js';
import { badges } from '../../data/badges.js';
import { missions } from '../../data/missions.js';
import { errors } from '../../data/errors.js';
import { checkBadges } from '../core/gamify.js';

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
        button('Export progress', () => exportProgress()),
        button('Import progress', () => importProgress()),
        button('Download completion card', () => downloadCompletionCard(s, lvl)),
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

function exportProgress() {
  const blob = new Blob([store.exportProgress()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = el('a', {
    href: url,
    download: `cli-academy-progress-${new Date().toISOString().slice(0, 10)}.json`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Progress exported', '⬇️');
  checkBadges();
}

function importProgress() {
  const input = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only' });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      store.importProgress(await file.text());
      toast('Progress imported', '⬆️');
      setTimeout(() => location.reload(), 500);
    } catch (err) {
      alert(err.message || 'Could not import that progress file.');
    } finally {
      input.remove();
    }
  });
  document.body.append(input);
  input.click();
}

function downloadCompletionCard(state, levelInfo) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, '#7c9cff');
  grad.addColorStop(1, '#34d399');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, 16);
  ctx.fillStyle = '#161b27';
  roundRect(ctx, 80, 80, 1040, 470, 24);
  ctx.fill();
  ctx.fillStyle = '#e7ecf5';
  ctx.font = '700 58px system-ui, sans-serif';
  ctx.fillText('CLI Academy Progress', 130, 175);
  ctx.fillStyle = '#9aa6bd';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(`Generated ${new Date().toLocaleDateString()}`, 130, 222);
  ctx.fillStyle = '#7c9cff';
  ctx.font = '700 96px system-ui, sans-serif';
  ctx.fillText(`Level ${levelInfo.level}`, 130, 350);
  ctx.fillStyle = '#e7ecf5';
  ctx.font = '700 40px system-ui, sans-serif';
  ctx.fillText(`${state.xp} XP`, 130, 425);
  ctx.fillText(`${state.completedLessons.length} lessons`, 390, 425);
  ctx.fillText(`${state.completedMissions.length} missions`, 700, 425);
  ctx.fillStyle = '#34d399';
  ctx.font = '700 30px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('▌_ CLI Academy', 130, 505);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = el('a', {
      href: url,
      download: `cli-academy-card-${new Date().toISOString().slice(0, 10)}.png`,
    });
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Completion card downloaded', '🖼️');
  }, 'image/png');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
