// badges.js — achievements. Each badge has a predicate over the store state.

export const badges = [
  { id: 'first-steps', icon: '👣', name: 'First Steps', desc: 'Complete your first lesson.', test: (s) => s.completedLessons.length >= 1 },
  { id: 'navigator', icon: '🧭', name: 'Navigator', desc: 'Finish the Navigation module.', test: (s) => s.completedModules.includes(3) },
  { id: 'file-master', icon: '📁', name: 'File Master', desc: 'Complete 5 lessons.', test: (s) => s.completedLessons.length >= 5 },
  { id: 'mission-1', icon: '🎯', name: 'Mission Accomplished', desc: 'Complete a guided mission.', test: (s) => s.completedMissions.length >= 1 },
  { id: 'scenario-solver', icon: '🧩', name: 'Scenario Solver', desc: 'Complete 4 guided missions.', test: (s) => s.completedMissions.length >= 4 },
  { id: 'hint-wise', icon: '💡', name: 'Hint Wise', desc: 'Use progressive hints to keep moving.', test: (s) => Object.keys(s.learning?.hints || {}).length >= 3 },
  { id: 'review-ready', icon: '🔁', name: 'Review Ready', desc: 'Practice after making terminal mistakes.', test: (s) => (s.learning?.history || []).length >= 5 },
  { id: 'portable-progress', icon: '💾', name: 'Portable Progress', desc: 'Export your local progress.', test: (s) => (s.learning?.exports || 0) >= 1 },
  { id: 'debugger', icon: '🐞', name: 'Debugger', desc: 'Solve 3 troubleshooting labs.', test: (s) => s.errorsSolved.length >= 3 },
  { id: 'git-rookie', icon: '🌿', name: 'Git Rookie', desc: 'Finish Git Fundamentals.', test: (s) => s.completedModules.includes(8) },
  { id: 'shortcut-pro', icon: '⌨️', name: 'Shortcut Pro', desc: 'Master 5 keyboard shortcuts.', test: (s) => s.shortcutsMastered.length >= 5 },
  { id: 'streak-3', icon: '🔥', name: 'On Fire', desc: 'Keep a 3-day streak.', test: (s) => s.streak.count >= 3 },
  { id: 'level-5', icon: '⭐', name: 'Rising Star', desc: 'Reach level 5.', test: (s, level) => level >= 5 },
  { id: 'certified', icon: '🏆', name: 'Certified', desc: 'Pass the CLI Academy certification.', test: (s) => !!s.certification },
  { id: 'completionist', icon: '💯', name: 'Completionist', desc: 'Complete every module.', test: (s) => s.completedModules.length >= 12 },
];
