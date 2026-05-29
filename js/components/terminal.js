// terminal.js — a reusable interactive terminal widget bound to a Shell.
// Handles rendering output, command history (arrow keys), tab completion, a
// blinking cursor, and emits an event after each command so hosts (missions,
// lessons, explorer) can react to filesystem changes.

import { el, announce } from '../core/dom.js';
import { Shell } from '../core/shell.js';
import { store } from '../core/store.js';

export class TerminalWidget {
  /**
   * @param {object} opts
   * @param {string} opts.os
   * @param {object} [opts.seed]
   * @param {string} [opts.welcome]
   * @param {function} [opts.onCommand]  called (line, shell) after each run
   */
  constructor(opts = {}) {
    this.opts = opts;
    this.shell = opts.shell || new Shell({ os: opts.os, seed: opts.seed });
    this.histIndex = -1;
    this.draft = '';
    this.build();
    if (opts.welcome !== false) this.printWelcome();
    if (opts.start) this.shell.run('cd ' + opts.start);
  }

  build() {
    this.output = el('div', { class: 'term-output', role: 'log', 'aria-live': 'polite', 'aria-label': 'Terminal output' });
    this.assist = el('div', { class: 'sr-only', 'aria-live': 'polite' });
    this.promptEl = el('span', { class: 'term-prompt' }, this.shell.prompt());
    this.input = el('input', {
      class: 'term-input',
      type: 'text',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: 'false',
      'aria-label': 'Terminal command input',
    });
    this.cursor = el('span', { class: 'term-cursor', 'aria-hidden': 'true' });
    this.inputLine = el('div', { class: 'term-inputline' }, [this.promptEl, el('span', { class: 'term-input-wrap' }, [this.input, this.cursor])]);

    this.el = el('div', { class: 'term', tabindex: '0' }, [
      el('div', { class: 'term-titlebar' }, [
        el('span', { class: 'term-dot red' }), el('span', { class: 'term-dot yellow' }), el('span', { class: 'term-dot green' }),
        el('span', { class: 'term-title' }, this.opts.title || 'cli-academy — zsh'),
      ]),
      el('div', { class: 'term-body' }, [this.output, this.inputLine, this.assist]),
    ]);

    this.el.addEventListener('click', () => this.input.focus());
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    this.input.addEventListener('input', () => this.syncCursor());
    this.syncCursor();
  }

  syncCursor() {
    // Position the fake cursor right after the typed text.
    this.cursor.style.setProperty('--len', this.input.value.length);
  }

  printWelcome() {
    const os = this.shell.os;
    this.printLine(`CLI Academy practice terminal (${os}). Type 'help' to begin.`, 'muted');
  }

  setOs(os) {
    this.shell.setOs(os);
    this.promptEl.textContent = this.shell.prompt();
  }

  focus() { this.input.focus(); }

  onKey(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.submit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.recall(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.recall(1);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      this.complete();
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      this.clearScreen();
    } else if (e.key === 'c' && e.ctrlKey) {
      e.preventDefault();
      this.echoInput();
      this.input.value = '';
      this.syncCursor();
    } else if (e.key === 'Escape') {
      this.input.value = '';
      this.histIndex = -1;
      this.syncCursor();
      this.assist.textContent = 'Command line cleared';
    }
  }

  echoInput() {
    this.printPromptLine(this.input.value + '^C');
  }

  recall(dir) {
    const h = this.shell.history;
    if (h.length === 0) return;
    if (this.histIndex === -1 && dir === -1) {
      this.draft = this.input.value;
      this.histIndex = h.length - 1;
    } else {
      this.histIndex += dir;
    }
    if (this.histIndex < 0) this.histIndex = 0;
    if (this.histIndex >= h.length) {
      this.histIndex = -1;
      this.input.value = this.draft;
      this.syncCursor();
      return;
    }
    this.input.value = h[this.histIndex];
    this.syncCursor();
  }

  complete() {
    const { matches, replace } = this.shell.complete(this.input.value);
    if (matches.length === 0) return;
    if (matches.length === 1) {
      const before = this.input.value.slice(0, this.input.value.length - replace.length);
      this.input.value = before + matches[0];
      this.syncCursor();
      this.assist.textContent = `Completed ${matches[0]}`;
    } else {
      // Show options and complete the common prefix.
      this.printPromptLine(this.input.value);
      this.printLine(matches.join('   '), 'muted');
      this.assist.textContent = `${matches.length} completions available`;
      const common = commonPrefix(matches);
      if (common.length > replace.length) {
        const before = this.input.value.slice(0, this.input.value.length - replace.length);
        this.input.value = before + common;
        this.syncCursor();
      }
    }
  }

  submit() {
    const value = this.input.value;
    this.printPromptLine(value);
    this.input.value = '';
    this.histIndex = -1;
    this.draft = '';
    this.syncCursor();

    const result = this.shell.run(value);
    if (value.trim()) store.rememberCommand(value);
    if (result.mistake && this.opts.trackMistakes !== false) {
      store.recordMistake(result.mistake.category, {
        command: value,
        message: result.mistake.message,
        context: this.opts.title || 'terminal',
      });
    }
    if (result.cleared) {
      this.output.replaceChildren();
    } else {
      for (const line of result.lines) this.renderLine(line);
    }
    this.promptEl.textContent = this.shell.prompt();
    this.scrollDown();
    if (result.lines?.some((line) => line.type === 'error')) announce('Terminal command returned an error', true);
    if (this.opts.onCommand) this.opts.onCommand(value, this.shell);
    this.el.dispatchEvent(new CustomEvent('command', { detail: { line: value, shell: this.shell } }));
  }

  renderLine(line) {
    if (line.parts) {
      const row = el('div', { class: 'term-line' });
      line.parts.forEach((p, i) => {
        row.append(el('span', { class: `term-${p.type}` }, p.text));
        if (i < line.parts.length - 1) row.append(document.createTextNode('  '));
      });
      this.output.append(row);
    } else {
      this.printLine(line.text, line.type);
    }
  }

  printLine(text, type = 'output') {
    this.output.append(el('div', { class: `term-line term-${type}` }, text || ' '));
    this.scrollDown();
  }

  printPromptLine(text) {
    const row = el('div', { class: 'term-line' }, [
      el('span', { class: 'term-prompt' }, this.shell.prompt()),
      el('span', {}, ' ' + text),
    ]);
    this.output.append(row);
  }

  clearScreen() {
    this.output.replaceChildren();
  }

  scrollDown() {
    const body = this.el.querySelector('.term-body');
    body.scrollTop = body.scrollHeight;
  }
}

function commonPrefix(arr) {
  if (arr.length === 0) return '';
  let prefix = arr[0];
  for (const s of arr) {
    while (!s.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}
