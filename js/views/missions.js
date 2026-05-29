// missions.js (view) — guided missions list and the interactive runner that
// validates each step against the live shell.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, badge, progressBar, toast } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';
import { missions, getMission } from '../../data/missions.js';
import { checkBadges } from '../core/gamify.js';
import { defaultSeed } from '../core/filesystem.js';
import { getReviewRecommendations } from '../core/adaptive.js';

export function renderMissions(navigate) {
  const s = store.get();
  const reviews = getReviewRecommendations(s, 2);
  const reviewPanel = reviews.length > 0 && card([
    el('div', { class: 'split-between wrap' }, [
      el('div', {}, [
        el('h3', {}, 'Recommended next'),
        el('p', { class: 'muted small' }, reviews[0].area.count
          ? `${reviews[0].area.label} has shown up ${reviews[0].area.count} time${reviews[0].area.count === 1 ? '' : 's'} in practice.`
          : 'Start here if you want a guided next step.'),
      ]),
      button(reviews[0].replay ? 'Replay review mission' : 'Start recommended mission', () => navigate(`/mission/${reviews[0].mission.id}`), { variant: 'primary' }),
    ]),
    el('div', { class: 'review-list compact' }, reviews.map(({ area, mission }) =>
      el('button', { class: 'review-row', onclick: () => navigate(`/mission/${mission.id}`) }, [
        el('span', { class: 'review-area' }, area.label),
        el('span', { class: 'review-title' }, `${mission.icon} ${mission.title}`),
        el('span', { class: 'muted small' }, area.tip),
      ])
    )),
  ], { class: 'review-card' });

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

  return page('Guided Missions', 'Real-world challenges. Each step is checked automatically — get progressive hints whenever you’re stuck.', [
    reviewPanel,
    list,
  ]);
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
        progressiveHint(step, `mission:${m.id}:${step.id}`),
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

function progressiveHint(step, contextId) {
  const hints = normalizeHints(step.hint);
  const labels = ['Concept hint', 'Command shape', 'Exact command'];
  let shown = 0;
  const hintText = el('div', { class: 'step-hint-text', hidden: true });
  const btn = el('button', {
    class: 'hint-toggle',
    type: 'button',
    onclick: () => {
      shown = Math.min(shown + 1, hints.length);
      const idx = shown - 1;
      store.recordHint(contextId, shown);
      hintText.hidden = false;
      hintText.replaceChildren(
        el('span', { class: 'hint-label' }, labels[idx] || 'Hint'),
        el('code', {}, hints[idx])
      );
      btn.textContent = shown >= hints.length ? 'Show exact hint again' : `Show hint ${shown + 1}`;
    },
  }, 'Show hint 1');
  return el('div', { class: 'step-hint' }, [btn, hintText]);
}

function normalizeHints(hint) {
  if (Array.isArray(hint)) return hint;
  return [
    'Think about the command category first.',
    'Use the command with the needed path or file name.',
    hint || 'Try the smallest command that completes the step.',
  ];
}
