// search.js — builds a flat searchable index across all content types and
// runs a simple ranked substring/fuzzy search for the global search palette.

import { commands } from '../../data/commands.js';
import { terminology } from '../../data/terminology.js';
import { shortcuts } from '../../data/shortcuts.js';
import { errors } from '../../data/errors.js';
import { modules } from '../../data/modules.js';

let index = null;

export function buildIndex() {
  if (index) return index;
  index = [];
  for (const c of commands) {
    index.push({ type: 'Command', label: c.name, sub: c.summary, route: `/reference#${c.id}`, text: `${c.name} ${c.summary} ${c.category}` });
  }
  for (const t of terminology) {
    index.push({ type: 'Term', label: t.term, sub: t.short, route: `/glossary#${t.id}`, text: `${t.term} ${t.short} ${t.definition}` });
  }
  for (const s of shortcuts) {
    index.push({ type: 'Shortcut', label: s.action, sub: s.category, route: `/shortcuts#${s.id}`, text: `${s.action} ${s.category}` });
  }
  for (const e of errors) {
    index.push({ type: 'Error', label: e.title, sub: e.cause.slice(0, 60) + '…', route: `/troubleshooting#${e.id}`, text: `${e.title} ${e.cause}` });
  }
  for (const m of modules) {
    index.push({ type: 'Module', label: m.title, sub: m.summary, route: `/module/${m.id}`, text: `${m.title} ${m.summary}` });
    for (const l of m.lessons) {
      index.push({ type: 'Lesson', label: l.title, sub: m.title, route: `/lesson/${l.id}`, text: `${l.title} ${m.title}` });
    }
  }
  return index;
}

export function search(query, limit = 20) {
  const idx = buildIndex();
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  const scored = [];
  for (const item of idx) {
    const hay = item.text.toLowerCase();
    const labelLower = item.label.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (!hay.includes(t)) { score = -1; break; }
      if (labelLower.startsWith(t)) score += 10;
      else if (labelLower.includes(t)) score += 5;
      else score += 1;
    }
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}
