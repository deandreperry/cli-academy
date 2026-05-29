// gamify.js — central place for XP/badge side effects so every view stays
// consistent. Awards XP with a toast and re-checks badge unlocks.

import { store, levelFromXp } from './store.js';
import { badges } from '../../data/badges.js';
import { toast } from '../components/ui.js';
import { announce } from './dom.js';

export function gainXp(amount, reason) {
  if (amount > 0) {
    store.addXp(amount, reason);
    toast(`+${amount} XP${reason ? ' · ' + reason : ''}`, '✨');
    announce(`Earned ${amount} experience points`);
  }
  checkBadges();
}

export function checkBadges() {
  const s = store.get();
  const level = levelFromXp(s.xp).level;
  for (const b of badges) {
    if (!s.badges.includes(b.id) && b.test(s, level)) {
      store.awardBadge(b.id);
      toast(`Badge unlocked: ${b.name}`, b.icon);
      announce(`Badge unlocked: ${b.name}`);
    }
  }
}
