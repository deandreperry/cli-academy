// troubleshooting.js — the troubleshooting lab. Shows realistic error output,
// asks the learner to choose the fix, and explains the cause + prevention.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, badge, toast } from '../components/ui.js';
import { errors } from '../../data/errors.js';
import { checkBadges } from '../core/gamify.js';

export function renderTroubleshooting() {
  const grid = el('div', { class: 'error-grid' }, errors.map(errorCard));
  return page('Troubleshooting Lab', 'Every developer hits these errors. Learn to read them, fix them, and prevent them.', [grid]);
}

function errorCard(e) {
  const solved = store.get().errorsSolved.includes(e.id);
  const feedback = el('div', { class: 'quiz-feedback', role: 'status' });
  let answered = solved;

  const optionsWrap = el('div', { class: 'error-options' }, e.options.map((opt) =>
    el('button', {
      class: 'error-option', type: 'button', disabled: solved || undefined,
      onclick: (ev) => {
        if (answered) return;
        answered = true;
        const correct = opt === e.answer;
        ev.currentTarget.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) {
          Array.from(optionsWrap.children).find((c) => c.textContent === e.answer)?.classList.add('correct');
        }
        Array.from(optionsWrap.children).forEach((c) => c.setAttribute('disabled', ''));
        reveal.hidden = false;
        feedback.innerHTML = correct ? '✓ Correct fix!' : '✗ Not the best fix — see below.';
        feedback.className = 'quiz-feedback ' + (correct ? 'ok' : 'err');
        if (correct && store.solveError(e.id)) { toast('+30 XP · Error solved', '🩺'); checkBadges(); }
      },
    }, opt)
  ));

  const reveal = el('div', { class: 'error-reveal', hidden: !solved }, [
    el('p', {}, [el('strong', {}, 'Why it happens: '), e.cause]),
    el('p', {}, [el('strong', {}, 'How to fix: '), e.explanation]),
    el('p', { class: 'prevention' }, [el('strong', {}, '🛡️ Prevent it: '), e.prevention]),
  ]);

  return card([
    el('div', { id: e.id, class: 'detail-head' }, [
      el('h3', { class: 'error-title' }, e.title),
      solved ? badge('Solved ✓', 'ok') : badge(e.severity),
    ]),
    el('div', { class: 'error-terminal' }, e.scenario.map((l) =>
      el('div', { class: 'eterm-line eterm-' + l.type }, l.text)
    )),
    el('p', { class: 'error-q' }, e.question),
    optionsWrap,
    feedback,
    reveal,
  ], { class: 'error-card' });
}
