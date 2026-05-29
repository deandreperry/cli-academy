// missions.js (view) — guided missions list and the interactive runner that
// validates each step against the live shell.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, badge, progressBar, toast } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';
import { missions, getMission } from '../../data/missions.js';
import { checkBadges } from '../core/gamify.js';
import { defaultSeed } from '../core/filesystem.js';

export function renderMissions(navigate) {
  const s = store.get();
  const list = el('div', { class: 'mission-grid' }, missions.map((m) => {
    const done = s.completedMissions.includes(m.id);
    return card([
      el('div', { class: 'mission-top' }, [
        el('span', { class: 'mission-icon', 'aria-hidden': 'true' }, m.icon),
        done && badge('Completed ✓', 'ok'),
      ]),
      el('h3', {}, m.title),
      el('p', { class: 'muted' }, m.brief),
      el('div', { class: 'mission-meta' }, [badge(m.difficulty), badge(`+${m.xp} XP`, 'xp')]),
      button(done ? 'Replay' : 'Start mission', () => navigate(`/mission/${m.id}`), { variant: 'primary' }),
    ], { class: 'mission-card' });
  }));

  return page('Guided Missions', 'Real-world challenges. Each step is checked automatically — get hints whenever you’re stuck.', [list]);
}

export function renderMissionRunner(navigate, params) {
  const m = getMission(params.id);
  if (!m) return page('Mission not found', '', [button('Missions', () => navigate('/missions'))]);

  const seed = m.seed ? { ...defaultSeed(), ...m.seed } : defaultSeed();
  let currentStep = 0;
  const stepEls = [];

  const stepsPanel = el('ol', { class: 'mission-steps' });
  m.steps.forEach((step, i) => {
    const li = el('li', { class: 'mission-step' }, [
      el('span', { class: 'step-num', 'aria-hidden': 'true' }, String(i + 1)),
      el('div', { class: 'step-body' }, [
        el('div', { class: 'step-instruction', html: step.instruction }),
        el('button', { class: 'hint-toggle', type: 'button', onclick: (e) => {
          const h = e.currentTarget.nextElementSibling;
          h.hidden = !h.hidden;
          e.currentTarget.textContent = h.hidden ? 'Show hint' : 'Hide hint';
        } }, 'Show hint'),
        el('div', { class: 'step-hint', hidden: true }, [el('code', {}, step.hint)]),
      ]),
    ]);
    stepEls.push(li);
    stepsPanel.append(li);
  });

  const progress = progressBar(0, 'Mission progress');
  const status = el('div', { class: 'mission-status', role: 'status' });

  const term = new TerminalWidget({
    os: store.get().os,
    seed,
    start: m.start,
    title: m.title + ' — zsh',
    onCommand: (line, shell) => validate(shell),
  });

  function validate(shell) {
    // Advance through all steps that are now satisfied (in order).
    while (currentStep < m.steps.length && m.steps[currentStep].check(shell)) {
      stepEls[currentStep].classList.add('done');
      currentStep++;
    }
    // Mark current active.
    stepEls.forEach((e, i) => e.classList.toggle('active', i === currentStep));
    const pct = (currentStep / m.steps.length) * 100;
    progress.querySelector('.progress-fill').style.width = pct + '%';
    progress.setAttribute('aria-valuenow', Math.round(pct));

    if (currentStep >= m.steps.length) {
      const isNew = store.completeMission(m.id, m.xp);
      status.innerHTML = '🎉 <strong>Mission complete!</strong>';
      status.className = 'mission-status done';
      if (isNew) { toast(`+${m.xp} XP · ${m.title}`, '🎯'); checkBadges(); }
    }
  }

  stepEls[0].classList.add('active');

  return page(`${m.icon} ${m.title}`, m.brief, [
    el('div', { class: 'breadcrumb' }, [el('a', { href: '#/missions' }, '← All missions'), badge(`+${m.xp} XP`, 'xp')]),
    el('div', { class: 'mission-layout' }, [
      card([el('h3', {}, 'Steps'), progress, stepsPanel, status], { class: 'mission-panel' }),
      el('div', { class: 'mission-term' }, [term.el, el('p', { class: 'muted small' }, 'Run the commands here. Steps check off automatically.')]),
    ]),
  ]);
}
