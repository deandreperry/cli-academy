// onboarding.js — first-run flow: pick OS and user type, then enter the app.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { button } from '../components/ui.js';

const OSES = [
  { id: 'mac', label: 'macOS', icon: '', note: 'Terminal.app · zsh' },
  { id: 'windows', label: 'Windows', icon: '⊞', note: 'PowerShell · cmd' },
  { id: 'linux', label: 'Linux', icon: '🐧', note: 'bash · zsh' },
];

const TYPES = [
  { id: 'beginner', label: 'Complete Beginner', icon: '🌱' },
  { id: 'casual', label: 'Casual User', icon: '☕' },
  { id: 'designer', label: 'UX Designer', icon: '🎨' },
  { id: 'frontend', label: 'Frontend Developer', icon: '💻' },
  { id: 'student', label: 'Student', icon: '🎓' },
  { id: 'career', label: 'Career Changer', icon: '🔁' },
  { id: 'pro', label: 'Professional Developer', icon: '🚀' },
];

export function renderOnboarding(onDone) {
  let step = 0;
  let os = store.get().os || 'mac';
  let userType = store.get().userType || 'beginner';

  const root = el('div', { class: 'onboarding' });

  function render() {
    root.replaceChildren(
      el('div', { class: 'onboard-card' }, [
        el('div', { class: 'onboard-brand' }, [
          el('span', { class: 'logo-mark', 'aria-hidden': 'true' }, '▌_'),
          el('span', { class: 'logo-text' }, 'CLI Academy'),
        ]),
        el('div', { class: 'onboard-steps', 'aria-hidden': 'true' }, [
          el('span', { class: 'dot' + (step >= 0 ? ' on' : '') }),
          el('span', { class: 'dot' + (step >= 1 ? ' on' : '') }),
        ]),
        step === 0 ? stepOs() : stepType(),
      ]),
    );
  }

  function stepOs() {
    return el('div', { class: 'onboard-step' }, [
      el('h1', { tabindex: '-1' }, 'What operating system do you use?'),
      el('p', { class: 'muted' }, 'We’ll show the right commands for your machine. You can change this anytime.'),
      el('div', { class: 'choice-grid' }, OSES.map((o) =>
        el('button', {
          class: 'choice' + (os === o.id ? ' selected' : ''),
          onclick: () => { os = o.id; render(); },
          'aria-pressed': os === o.id ? 'true' : 'false',
        }, [
          el('span', { class: 'choice-icon', 'aria-hidden': 'true' }, o.icon || ''),
          el('span', { class: 'choice-label' }, o.label),
          el('span', { class: 'choice-note' }, o.note),
        ])
      )),
      el('div', { class: 'onboard-actions' }, [button('Continue', () => { step = 1; render(); }, { variant: 'primary' })]),
    ]);
  }

  function stepType() {
    return el('div', { class: 'onboard-step' }, [
      el('h1', { tabindex: '-1' }, 'What best describes you?'),
      el('p', { class: 'muted' }, 'This helps us tailor encouragement and examples.'),
      el('div', { class: 'choice-grid types' }, TYPES.map((t) =>
        el('button', {
          class: 'choice' + (userType === t.id ? ' selected' : ''),
          onclick: () => { userType = t.id; render(); },
          'aria-pressed': userType === t.id ? 'true' : 'false',
        }, [
          el('span', { class: 'choice-icon', 'aria-hidden': 'true' }, t.icon),
          el('span', { class: 'choice-label' }, t.label),
        ])
      )),
      el('div', { class: 'onboard-actions' }, [
        button('Back', () => { step = 0; render(); }),
        button('Start learning', () => {
          store.set({ os, userType, onboarded: true });
          onDone();
        }, { variant: 'primary' }),
      ]),
    ]);
  }

  render();
  return root;
}
