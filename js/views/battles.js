// battles.js — gamified command challenges: speed, efficiency and debugging,
// running against the live shell with a countdown timer and XP rewards.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, badge } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';
import { defaultSeed } from '../core/filesystem.js';
import { gainXp } from '../core/gamify.js';

const BATTLES = [
  {
    id: 'speed-scaffold',
    title: 'Speed Challenge: Scaffold a Project',
    icon: '⚡',
    kind: 'Speed',
    time: 45,
    xp: 50,
    goal: 'Create folder <code>app</code>, enter it, and create <code>index.html</code>, <code>style.css</code> and <code>main.js</code>.',
    check: (s) => { const d = s.fs.resolve('~/app') || s.fs.resolve('app'); return d && d.type === 'dir' && ['index.html', 'style.css', 'main.js'].every((f) => d.children.has(f)); },
  },
  {
    id: 'efficiency-nest',
    title: 'Efficiency Challenge: Nested Folders',
    icon: '🎯',
    kind: 'Efficiency',
    time: 60,
    xp: 60,
    goal: 'Create the path <code>src/components/ui</code> in as few commands as possible (hint: <code>mkdir -p</code>).',
    check: (s) => !!(s.fs.resolve('~/src/components/ui') || s.fs.resolve('src/components/ui')),
    par: 1,
  },
  {
    id: 'debug-cleanup',
    title: 'Debugging Challenge: Clean the Mess',
    icon: '🐞',
    kind: 'Debugging',
    time: 60,
    xp: 70,
    seed: { ...defaultSeed(), junk: { 'temp1.log': '', 'temp2.log': '', keep: { 'data.txt': '' } } },
    goal: 'A folder <code>junk</code> contains log files but one important <code>keep</code> folder. Delete <code>junk/temp1.log</code> and <code>junk/temp2.log</code> but keep <code>junk/keep</code>.',
    check: (s) => { const j = s.fs.resolve('~/junk') || s.fs.resolve('junk'); return j && !j.children.has('temp1.log') && !j.children.has('temp2.log') && j.children.has('keep'); },
  },
];

export function renderBattles() {
  const list = el('div', { class: 'battle-grid' }, BATTLES.map((b) => {
    const best = store.get().battleHighScores[b.id];
    return card([
      el('div', { class: 'mission-top' }, [el('span', { class: 'mission-icon' }, b.icon), badge(b.kind, 'xp')]),
      el('h3', {}, b.title),
      el('div', { class: 'block-text', html: '<p>' + b.goal + '</p>' }),
      el('div', { class: 'mission-meta' }, [badge(`⏱ ${b.time}s`), badge(`+${b.xp} XP`, 'xp'), best != null && badge(`Best: ${best} pts`, 'ok')]),
      button('Play', () => startBattle(b), { variant: 'primary' }),
    ], { class: 'battle-card' });
  }));

  const arena = el('div', { class: 'battle-arena' });

  function startBattle(b) {
    let remaining = b.time;
    let finished = false;
    const seed = b.seed || defaultSeed();

    const timerEl = el('span', { class: 'battle-timer' }, `⏱ ${remaining}s`);
    const result = el('div', { class: 'battle-result', role: 'status' });
    const term = new TerminalWidget({
      os: store.get().os, seed, title: b.title,
      onCommand: (line, shell) => {
        if (finished) return;
        if (b.check(shell)) finish(true);
      },
    });

    const interval = setInterval(() => {
      remaining--;
      timerEl.textContent = `⏱ ${remaining}s`;
      if (remaining <= 10) timerEl.classList.add('low');
      if (remaining <= 0) finish(false);
    }, 1000);

    function finish(won) {
      if (finished) return;
      finished = true;
      clearInterval(interval);
      if (won) {
        const cmds = term.shell.history.length;
        const timeBonus = Math.max(0, remaining) * 2;
        const effBonus = b.par ? Math.max(0, (5 - cmds)) * 10 : 0;
        const score = b.xp + timeBonus + effBonus;
        store.recordBattle(b.id, score);
        gainXp(b.xp, b.title);
        result.innerHTML = `🏆 <strong>Victory!</strong> Score ${score} (${cmds} commands, ${remaining}s left). +${b.xp} XP`;
        result.className = 'battle-result win';
      } else {
        result.innerHTML = '⌛ <strong>Time’s up!</strong> Try again — you’ve got this.';
        result.className = 'battle-result lose';
      }
    }

    arena.replaceChildren(card([
      el('div', { class: 'split-between' }, [el('h3', {}, `${b.icon} ${b.title}`), timerEl]),
      el('div', { class: 'block-text', html: '<p>' + b.goal + '</p>' }),
      term.el,
      result,
      el('div', { class: 'split-end' }, [button('Give up', () => finish(false)), button('New battle', () => arena.replaceChildren())]),
    ]));
    arena.scrollIntoView({ behavior: 'smooth', block: 'start' });
    term.focus();
  }

  return page('🎮 Command Battles', 'Gamified challenges against the clock. Earn XP, beat your best score, and build real speed.', [arena, list]);
}
