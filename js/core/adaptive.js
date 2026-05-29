// adaptive.js — turns local practice signals into review recommendations.

import { missions } from '../../data/missions.js';

export const WEAK_AREA_LABELS = {
  command: 'Command names',
  path: 'Paths and folders',
  permission: 'Permissions',
  flag: 'Flags and options',
  pipe: 'Pipes and redirection',
  git: 'Git workflow',
  filesystem: 'File operations',
  syntax: 'Command syntax',
};

const CATEGORY_MISSIONS = {
  command: ['navigate-project', 'inspect-logs'],
  path: ['organize', 'recover-file', 'navigate-project'],
  permission: ['permissions-fix'],
  flag: ['inspect-logs', 'permissions-fix'],
  pipe: ['inspect-logs'],
  git: ['git-flow'],
  filesystem: ['portfolio', 'organize', 'recover-file'],
  syntax: ['portfolio', 'navigate-project'],
};

const CATEGORY_TIPS = {
  command: 'Slow down and check the exact command name before adding options.',
  path: 'Use pwd first, then ls, then cd one folder at a time until paths feel predictable.',
  permission: 'Read the error, inspect with ls -l, then decide whether chmod is the right fix.',
  flag: 'Flags change command behavior. Try the plain command, then add one flag at a time.',
  pipe: 'Think left to right: the first command creates text, the next command filters or counts it.',
  git: 'Git has a rhythm: init, status, add, commit, then status again.',
  filesystem: 'Name the source and destination clearly before running mv, cp, or rm.',
  syntax: 'Quotes, spaces, and option order matter. Re-type the smallest working version first.',
};

export function getWeakAreas(state, limit = 3) {
  const mistakes = state.learning?.mistakes || {};
  return Object.entries(mistakes)
    .map(([category, data]) => ({
      category,
      label: WEAK_AREA_LABELS[category] || titleCase(category),
      count: data.count || 0,
      lastSeen: data.lastSeen,
      tip: CATEGORY_TIPS[category] || 'Review the commands you missed, then retry a short mission.',
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || String(b.lastSeen || '').localeCompare(String(a.lastSeen || '')))
    .slice(0, limit);
}

export function getReviewRecommendations(state, limit = 3) {
  const completed = new Set(state.completedMissions || []);
  const picked = [];

  for (const area of getWeakAreas(state, 6)) {
    const candidates = CATEGORY_MISSIONS[area.category] || [];
    for (const id of candidates) {
      const mission = missions.find((m) => m.id === id);
      if (mission && !picked.some((item) => item.mission.id === mission.id)) {
        picked.push({ area, mission, replay: completed.has(mission.id) });
        break;
      }
    }
    if (picked.length >= limit) return picked;
  }

  for (const mission of missions) {
    if (!completed.has(mission.id) && !picked.some((item) => item.mission.id === mission.id)) {
      picked.push({
        area: {
          category: 'practice',
          label: 'Next practice',
          count: 0,
          tip: 'Build confidence by completing another real-world task.',
        },
        mission,
        replay: false,
      });
    }
    if (picked.length >= limit) break;
  }

  return picked;
}

function titleCase(value) {
  return String(value).replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
