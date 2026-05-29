// workflows.js (view) — developer workflow walkthroughs with OS variants.

import { el } from '../core/dom.js';
import { store } from '../core/store.js';
import { page, card, codeBlock, osTabs, osKey } from '../components/ui.js';
import { workflows } from '../../data/workflows.js';

export function renderWorkflows() {
  const list = el('div', { class: 'workflow-list' }, workflows.map(workflowCard));
  return page('Developer Workflow Training', 'How professionals actually use the terminal — explained step by step for your platform.', [list]);
}

function workflowCard(w) {
  let os = store.get().os === 'windows' ? 'windows' : store.get().os === 'linux' ? 'linux' : 'mac';
  const stepsWrap = el('div', { class: 'workflow-steps' });

  function paint() {
    const key = osKey(os);
    stepsWrap.replaceChildren(...w.steps.map((step, i) =>
      el('div', { class: 'workflow-step' }, [
        el('span', { class: 'wf-num', 'aria-hidden': 'true' }, String(i + 1)),
        el('div', { class: 'wf-body' }, [
          codeBlock(step.cmd[key] || step.cmd.mac),
          el('p', { class: 'muted wf-explain' }, step.explain),
        ]),
      ])
    ));
  }
  paint();

  return card([
    el('div', { class: 'detail-head' }, [el('h3', {}, `${w.icon} ${w.title}`)]),
    el('p', { class: 'lead' }, w.summary),
    osTabs((next) => { os = next; paint(); }, os),
    stepsWrap,
  ], { class: 'workflow-card' });
}
