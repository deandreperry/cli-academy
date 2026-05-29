// quiz.js — module quiz, assembled from the quiz blocks inside that module's
// lessons. Passing marks the module complete and awards bonus XP.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, progressBar } from '../components/ui.js';
import { getModule } from '../../data/modules.js';
import { gainXp } from '../core/gamify.js';

export function renderQuiz(navigate, params) {
  const m = getModule(params.id);
  if (!m) return page('Quiz not found', '', [button('Roadmap', () => navigate('/roadmap'))]);

  const questions = m.lessons.flatMap((l) => l.blocks.filter((b) => b.type === 'quiz'));
  if (questions.length === 0) {
    return page(`${m.title} Quiz`, '', [
      card([el('p', {}, 'This module has no quiz questions yet — complete the lessons to finish it.'), button('Back', () => navigate(`/module/${m.id}`))]),
    ]);
  }

  let current = 0;
  let correct = 0;
  const root = el('div');

  function renderQuestion() {
    const q = questions[current];
    let answered = false;
    const feedback = el('div', { class: 'quiz-feedback', role: 'status' });
    const opts = el('div', { class: 'quiz-options' }, q.options.map((opt, i) =>
      el('button', {
        class: 'quiz-option', type: 'button',
        onclick: (e) => {
          if (answered) return;
          answered = true;
          const ok = i === q.answer;
          if (ok) correct++;
          e.currentTarget.classList.add(ok ? 'correct' : 'wrong');
          if (!ok) opts.children[q.answer].classList.add('correct');
          feedback.innerHTML = (ok ? '✓ Correct! ' : '✗ ') + q.explain;
          feedback.className = 'quiz-feedback ' + (ok ? 'ok' : 'err');
          Array.from(opts.children).forEach((c) => c.setAttribute('disabled', ''));
          nextBtn.removeAttribute('disabled');
          nextBtn.focus();
        },
      }, opt)
    ));
    const nextBtn = button(current === questions.length - 1 ? 'See results' : 'Next →', () => {
      current++;
      if (current >= questions.length) showResults();
      else renderQuestion();
    }, { variant: 'primary' });
    nextBtn.setAttribute('disabled', '');

    root.replaceChildren(
      card([
        progressBar(((current) / questions.length) * 100, 'Quiz progress'),
        el('p', { class: 'muted small' }, `Question ${current + 1} of ${questions.length}`),
        el('h2', { class: 'quiz-q', html: q.q }),
        opts,
        feedback,
        el('div', { class: 'split-end' }, [nextBtn]),
      ]),
    );
  }

  function showResults() {
    const pct = Math.round((correct / questions.length) * 100);
    const passed = pct >= 70;
    store.recordQuiz(m.id, pct);
    if (passed) {
      store.completeModule(m.id);
      gainXp(40, `${m.title} quiz`);
    }
    root.replaceChildren(
      card([
        el('div', { class: 'quiz-result' }, [
          el('div', { class: 'quiz-score' + (passed ? ' pass' : ' fail') }, `${pct}%`),
          el('h2', {}, passed ? '🎉 Passed!' : 'Keep practising'),
          el('p', { class: 'muted' }, `You got ${correct} of ${questions.length} correct.`),
          el('div', { class: 'split-center' }, [
            button('Retry', () => { current = 0; correct = 0; renderQuestion(); }),
            button('Back to module', () => navigate(`/module/${m.id}`), { variant: 'primary' }),
          ]),
        ]),
      ]),
    );
  }

  renderQuestion();
  return page(`🧪 ${m.title} Quiz`, null, [root]);
}
