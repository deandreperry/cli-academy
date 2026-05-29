// certification.js (view) — the final assessment: a written quiz plus a
// practical terminal exercise, ending in a printable certificate.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, button, progressBar } from '../components/ui.js';
import { TerminalWidget } from '../components/terminal.js';
import { certQuestions, CERT_PASS } from '../../data/certification.js';
import { gainXp } from '../core/gamify.js';

const QUIZ_COUNT = Math.min(50, certQuestions.length);

export function renderCertification(navigate) {
  const root = el('div');
  const existing = store.get().certification;

  function intro() {
    root.replaceChildren(card([
      el('h2', {}, '🏆 CLI Academy Certification'),
      el('p', { class: 'lead' }, `Prove your command-line skills with a ${QUIZ_COUNT}-question assessment and a hands-on terminal exercise.`),
      el('ul', { class: 'bullet' }, [
        el('li', {}, `${QUIZ_COUNT} multiple-choice questions`),
        el('li', {}, '1 practical terminal challenge'),
        el('li', {}, `Pass mark: ${Math.round(CERT_PASS * 100)}%`),
        el('li', {}, 'Earn a printable certificate'),
      ]),
      existing && el('div', { class: 'cert-note ok' }, `Last result: ${existing.score}% on ${new Date(existing.date).toLocaleDateString()}`),
      el('div', { class: 'split-center' }, [
        button('Begin assessment', startQuiz, { variant: 'primary' }),
        existing && button('View my certificate', () => showCertificate(existing.score, existing.name)),
      ]),
    ]));
  }

  // --- Quiz phase ---
  function startQuiz() {
    const questions = shuffle(certQuestions.slice()).slice(0, QUIZ_COUNT);
    let i = 0, correct = 0;

    function renderQ() {
      const q = questions[i];
      let answered = false;
      const feedback = el('div', { class: 'quiz-feedback', role: 'status' });
      const opts = el('div', { class: 'quiz-options' }, q.o.map((opt, idx) =>
        el('button', { class: 'quiz-option', type: 'button', onclick: (e) => {
          if (answered) return; answered = true;
          const ok = idx === q.a; if (ok) correct++;
          e.currentTarget.classList.add(ok ? 'correct' : 'wrong');
          if (!ok) opts.children[q.a].classList.add('correct');
          Array.from(opts.children).forEach((c) => c.setAttribute('disabled', ''));
          feedback.textContent = ok ? '✓ Correct' : '✗ Correct answer highlighted';
          feedback.className = 'quiz-feedback ' + (ok ? 'ok' : 'err');
          nextBtn.removeAttribute('disabled'); nextBtn.focus();
        } }, opt)
      ));
      const nextBtn = button(i === questions.length - 1 ? 'Finish quiz →' : 'Next →', () => {
        i++; if (i >= questions.length) startPractical(correct, questions.length); else renderQ();
      }, { variant: 'primary' });
      nextBtn.setAttribute('disabled', '');

      root.replaceChildren(card([
        progressBar((i / questions.length) * 100, 'Assessment progress'),
        el('p', { class: 'muted small' }, `Question ${i + 1} of ${questions.length}`),
        el('h2', { class: 'quiz-q' }, q.q),
        opts, feedback,
        el('div', { class: 'split-end' }, [nextBtn]),
      ]));
    }
    renderQ();
  }

  // --- Practical phase ---
  function startPractical(quizCorrect, quizTotal) {
    let done = false;
    const status = el('div', { class: 'try-status', role: 'status' });
    const term = new TerminalWidget({
      os: store.get().os, title: 'certification — practical',
      onCommand: (line, shell) => {
        const target = shell.fs.resolve('~/cli-cert') || shell.fs.resolve('cli-cert');
        const ok = target && target.type === 'dir' && target.children.has('index.html') && target.children.has('README.md');
        if (ok && !done) {
          done = true;
          status.textContent = '✓ Practical complete!';
          status.className = 'try-status ok';
          finishBtn.removeAttribute('disabled');
        }
      },
    });
    const finishBtn = button('See my result', () => finish(quizCorrect, quizTotal), { variant: 'primary' });
    finishBtn.setAttribute('disabled', '');

    root.replaceChildren(card([
      el('h2', {}, 'Practical exercise'),
      el('p', {}, 'In the terminal below: create a folder called ', el('code', {}, 'cli-cert'), ', enter it, and create both ', el('code', {}, 'index.html'), ' and ', el('code', {}, 'README.md'), '.'),
      term.el,
      status,
      el('div', { class: 'split-end' }, [finishBtn]),
    ]));
    term.focus();
  }

  function finish(quizCorrect, quizTotal) {
    // Practical worth 10 of the weighted score; quiz the rest.
    const quizPct = quizCorrect / quizTotal;
    const score = Math.round((quizPct * 0.9 + 0.1) * 100); // practical done = +10%
    const passed = score >= CERT_PASS * 100;

    if (passed) {
      const name = (store.get().certification?.name) || promptName();
      store.set({ certification: { score, date: new Date().toISOString(), name } });
      gainXp(150, 'Certification passed');
      showCertificate(score, name);
    } else {
      root.replaceChildren(card([
        el('div', { class: 'quiz-result' }, [
          el('div', { class: 'quiz-score fail' }, `${score}%`),
          el('h2', {}, 'Not quite there'),
          el('p', { class: 'muted' }, `You need ${Math.round(CERT_PASS * 100)}% to pass. Review the modules and try again — you’re close!`),
          el('div', { class: 'split-center' }, [button('Retry', startQuiz, { variant: 'primary' }), button('Back to roadmap', () => navigate('/roadmap'))]),
        ]),
      ]));
    }
  }

  function promptName() {
    return (window.prompt('Enter your name for the certificate:', '') || 'CLI Academy Graduate').slice(0, 60);
  }

  function showCertificate(score, name) {
    const cert = el('div', { class: 'certificate', id: 'certificate' }, [
      el('div', { class: 'cert-border' }, [
        el('div', { class: 'cert-seal', 'aria-hidden': 'true' }, '🏆'),
        el('p', { class: 'cert-kicker' }, 'CLI ACADEMY'),
        el('h2', { class: 'cert-h' }, 'Certificate of Completion'),
        el('p', { class: 'cert-presented' }, 'This certifies that'),
        el('p', { class: 'cert-name' }, name),
        el('p', { class: 'cert-body' }, 'has demonstrated proficiency in command-line fundamentals, file system navigation, Git, Node.js workflows and troubleshooting.'),
        el('div', { class: 'cert-foot' }, [
          el('div', {}, [el('div', { class: 'cert-score' }, `${score}%`), el('div', { class: 'cert-label' }, 'Final Score')]),
          el('div', {}, [el('div', { class: 'cert-date' }, new Date().toLocaleDateString()), el('div', { class: 'cert-label' }, 'Date')]),
        ]),
      ]),
    ]);
    root.replaceChildren(
      el('div', { class: 'cert-stage' }, [
        cert,
        el('div', { class: 'split-center no-print' }, [
          button('🖨️ Print / Save as PDF', () => window.print(), { variant: 'primary' }),
          button('Back to home', () => navigate('/')),
        ]),
      ]),
    );
  }

  intro();
  return page('Certification', null, [root]);
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
