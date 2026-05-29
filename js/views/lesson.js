// lesson.js — renders a single lesson's content blocks, including interactive
// terminal "try" steps and inline quizzes, then awards XP on completion.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, codeBlock, osTabs, osKey, toast } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';
import { getLesson } from '../../data/modules.js';
import { checkBadges } from '../core/gamify.js';

export function renderLesson(navigate, params) {
  const found = getLesson(params.id);
  if (!found) return page('Lesson not found', '', [button('Back to roadmap', () => navigate('/roadmap'))]);
  const { module: mod, lesson } = found;
  const s = store.get();

  // Track interactive requirements so the lesson can be "completed".
  const required = lesson.blocks.filter((b) => b.type === 'try' || b.type === 'quiz').length;
  const satisfied = new Set();

  const blocks = el('div', { class: 'lesson-blocks' });
  lesson.blocks.forEach((b, i) => blocks.append(renderBlock(b, i, () => {
    satisfied.add(i);
    updateComplete();
  })));

  const completeBtn = button('Complete lesson  ✓', () => finish(), { variant: 'primary' });
  const alreadyDone = s.completedLessons.includes(lesson.id);
  if (alreadyDone) completeBtn.textContent = 'Completed ✓';

  function updateComplete() {
    if (satisfied.size >= required) completeBtn.removeAttribute('disabled');
  }
  if (required > 0 && !alreadyDone) completeBtn.setAttribute('disabled', '');

  function finish() {
    const lessonIdx = mod.lessons.findIndex((l) => l.id === lesson.id);
    const isNew = store.completeLesson(lesson.id, 20);
    if (isNew) { toast('+20 XP · Lesson complete', '✨'); checkBadges(); }
    // Mark module complete if all lessons done.
    if (mod.lessons.every((l) => store.get().completedLessons.includes(l.id))) {
      store.completeModule(mod.id);
    }
    const next = mod.lessons[lessonIdx + 1];
    if (next) navigate(`/lesson/${next.id}`);
    else navigate(`/module/${mod.id}`);
  }

  const idx = mod.lessons.findIndex((l) => l.id === lesson.id);

  return page(lesson.title, `Module ${mod.id} · ${mod.title}`, [
    el('div', { class: 'breadcrumb' }, [
      el('a', { href: `#/module/${mod.id}` }, `← ${mod.title}`),
      el('span', { class: 'muted small' }, `Lesson ${idx + 1} of ${mod.lessons.length}`),
    ]),
    blocks,
    el('div', { class: 'lesson-footer' }, [
      idx > 0 && button('← Previous', () => navigate(`/lesson/${mod.lessons[idx - 1].id}`)),
      completeBtn,
    ]),
  ]);
}

function renderBlock(b, i, onSatisfied) {
  switch (b.type) {
    case 'text':
      return el('div', { class: 'block-text', html: `<p>${b.html}</p>` });
    case 'note':
      return el('div', { class: 'block-note' }, [el('div', { html: b.html })]);
    case 'command':
      return commandBlock(b);
    case 'try':
      return tryBlock(b, onSatisfied);
    case 'quiz':
      return quizBlock(b, onSatisfied);
    default:
      return el('div', {});
  }
}

function commandBlock(b) {
  let os = store.get().os === 'windows' ? 'windows' : store.get().os === 'linux' ? 'linux' : 'mac';
  const codeWrap = el('div');
  const explain = el('p', { class: 'cmd-explain muted' }, b.explain);
  function paint() {
    const key = osKey(os);
    const cmd = b[key] || b.mac;
    codeWrap.replaceChildren(codeBlock(cmd));
  }
  paint();
  return card([
    el('div', { class: 'cmd-task' }, [el('span', { class: 'cmd-tag' }, 'TASK'), b.task]),
    osTabs((next) => { os = next; paint(); }, os),
    codeWrap,
    explain,
  ], { class: 'command-card' });
}

function tryBlock(b, onSatisfied) {
  const status = el('div', { class: 'try-status', role: 'status' }, '');
  const term = new TerminalWidget({
    os: store.get().os,
    onCommand: (line, shell) => {
      if (b.check(shell)) {
        status.textContent = '✓ Nice — step complete!';
        status.className = 'try-status ok';
        onSatisfied();
      }
    },
  });
  return card([
    el('div', { class: 'try-head' }, [el('span', { class: 'cmd-tag try' }, 'TRY IT'), el('div', { html: b.instruction })]),
    term.el,
    status,
  ], { class: 'try-card' });
}

function quizBlock(b, onSatisfied) {
  const feedback = el('div', { class: 'quiz-feedback', role: 'status' });
  let answered = false;
  const opts = el('div', { class: 'quiz-options' }, b.options.map((opt, i) =>
    el('button', {
      class: 'quiz-option', type: 'button',
      onclick: (e) => {
        if (answered) return;
        answered = true;
        const correct = i === b.answer;
        e.currentTarget.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) opts.children[b.answer].classList.add('correct');
        feedback.innerHTML = (correct ? '✓ Correct! ' : '✗ Not quite. ') + b.explain;
        feedback.className = 'quiz-feedback ' + (correct ? 'ok' : 'err');
        Array.from(opts.children).forEach((c) => c.setAttribute('disabled', ''));
        onSatisfied();
      },
    }, opt)
  ));
  return card([
    el('div', { class: 'quiz-q' }, [el('span', { class: 'cmd-tag quiz' }, 'QUIZ'), el('div', { html: b.q })]),
    opts,
    feedback,
  ], { class: 'quiz-card' });
}
