// shortcuts.js — keyboard shortcut academy with a live practice mode that
// detects the keys the learner presses.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, badge, button, toast } from '../components/ui.js';
import { shortcuts, shortcutCategories } from '../../data/shortcuts.js';
import { checkBadges } from '../core/gamify.js';

export function renderShortcuts() {
  const os = store.get().os === 'windows' ? 'windows' : 'mac';

  const browse = el('div', { class: 'shortcut-cats' }, shortcutCategories.map((cat) =>
    el('section', { class: 'shortcut-cat' }, [
      el('h3', {}, cat),
      el('div', { class: 'shortcut-list' }, shortcuts.filter((s) => s.category === cat).map((s) => {
        const mastered = store.get().shortcutsMastered.includes(s.id);
        return el('div', { class: 'shortcut-row' }, [
          el('div', {}, [
            el('div', { class: 'shortcut-action' }, s.action),
            el('div', { class: 'shortcut-note muted small' }, s.note),
          ]),
          el('div', { class: 'shortcut-keys' }, [renderKeys(s.keys[os] || s.keys.mac), mastered && badge('✓', 'ok')]),
        ]);
      })),
    ])
  ));

  return page('Keyboard Shortcut Academy', 'Learn the key combinations that make you fast — then practice them live.', [
    card([
      el('h3', {}, '🎮 Practice mode'),
      el('p', { class: 'muted' }, 'We’ll name an action — press the right keys to score. Detected here in the browser.'),
      practiceMode(os),
    ], { class: 'practice-card' }),
    el('h2', { class: 'section-heading' }, 'All shortcuts'),
    browse,
  ]);
}

function renderKeys(combo) {
  return el('span', { class: 'kbd-combo' }, combo.split('+').flatMap((k, i) =>
    i === 0 ? [el('kbd', {}, k)] : [el('span', { class: 'kbd-plus' }, '+'), el('kbd', {}, k)]
  ));
}

function practiceMode(os) {
  const pool = shortcuts.slice();
  let current = null;
  let score = 0;
  let active = false;

  const prompt = el('div', { class: 'practice-prompt' }, 'Press “Start” to begin.');
  const keysShown = el('div', { class: 'practice-keys' });
  const feedback = el('div', { class: 'practice-feedback', role: 'status' });
  const scoreEl = el('span', { class: 'practice-score' }, 'Score: 0');

  function next() {
    current = pool[Math.floor(Math.random() * pool.length)];
    prompt.textContent = current.action;
    keysShown.replaceChildren(renderKeys(current.keys[os] || current.keys.mac));
    feedback.textContent = '';
  }

  function start() {
    active = true; score = 0; scoreEl.textContent = 'Score: 0';
    next();
    startBtn.textContent = 'Restart';
    area.focus();
  }

  function onKey(e) {
    if (!active || !current) return;
    // Build a normalized combo string.
    const parts = [];
    if (e.ctrlKey) parts.push('ctrl');
    if (e.metaKey) parts.push('meta');
    if (e.shiftKey) parts.push('shift');
    if (e.altKey) parts.push('alt');
    const key = e.key.toLowerCase();
    if (!['control', 'meta', 'shift', 'alt'].includes(key)) parts.push(key === ' ' ? 'space' : key);
    const combo = parts.join('+');
    if (parts.length <= 1 && !['tab', 'home', 'end'].includes(key)) return; // wait for a real combo
    e.preventDefault();

    if (current.detect.includes(combo)) {
      score += 10;
      scoreEl.textContent = 'Score: ' + score;
      feedback.textContent = '✓ Correct!';
      feedback.className = 'practice-feedback ok';
      if (store.masterShortcut(current.id)) { toast('+5 XP · Shortcut mastered', '⌨️'); checkBadges(); }
      setTimeout(next, 500);
    } else {
      feedback.textContent = `✗ That was ${combo}. Try again.`;
      feedback.className = 'practice-feedback err';
    }
  }

  const startBtn = button('Start', start, { variant: 'primary' });
  const area = el('div', {
    class: 'practice-area', tabindex: '0', role: 'application',
    'aria-label': 'Shortcut practice area. Press the shown key combination.',
    onkeydown: onKey,
  }, [prompt, keysShown, feedback]);

  return el('div', {}, [
    el('div', { class: 'split-between' }, [startBtn, scoreEl]),
    area,
    el('p', { class: 'muted small' }, 'Click the box first so it captures your keys. Browser-reserved combos (like Cmd+W) can’t be intercepted.'),
  ]);
}
