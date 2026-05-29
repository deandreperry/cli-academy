// store.js — central application state with localStorage persistence and a
// lightweight pub/sub layer. Designed so a future backend can swap the
// persistence adapter without touching consumers.

const STORAGE_KEY = 'cli-academy:v1';

const DEFAULT_STATE = {
  version: 2,
  onboarded: false,
  os: 'mac', // 'mac' | 'windows' | 'linux'
  userType: 'beginner',
  theme: 'dark', // dark | light | developer | green | amber
  reducedMotion: false,
  highContrast: false,
  // Progress
  xp: 0,
  streak: { count: 0, lastActive: null },
  completedLessons: [],   // lesson ids
  completedMissions: [],  // mission ids
  completedModules: [],   // module ids
  quizScores: {},         // moduleId -> best score
  shortcutsMastered: [],  // shortcut ids
  errorsSolved: [],       // error ids
  badges: [],             // badge ids
  certification: null,    // { score, date, name }
  battleHighScores: {},   // battleId -> best
  learning: {
    mistakes: {},          // category -> { count, lastSeen, examples[] }
    history: [],           // recent mistake events
    hints: {},             // contextId -> { count, deepest, lastUsed }
    shellHistory: [],      // cross-session command recall
    exports: 0,
    imports: 0,
  },
  lastSeen: null,
};

// Persistence adapter — abstracts localStorage so it can be replaced later
// (e.g. with a remote API for user accounts) without changing the store.
const adapter = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn('Failed to load state', err);
      return null;
    }
  },
  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to persist state', err);
    }
  },
};

class Store {
  constructor() {
    const saved = adapter.load();
    this.state = normalizeState(saved);
    // Ensure nested defaults exist after a partial load / version bump.
    this.listeners = new Set();
    this.touchStreak();
  }

  get() {
    return this.state;
  }

  /** Shallow-merge a patch and persist + notify. */
  set(patch) {
    Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
    this.persist();
  }

  persist() {
    this.state.lastSeen = new Date().toISOString();
    adapter.save(this.state);
    this.emit();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn(this.state);
  }

  // ---- Domain helpers -----------------------------------------------------

  addXp(amount, reason = '') {
    this.state.xp += amount;
    this.persist();
    return { amount, reason, total: this.state.xp };
  }

  level() {
    // Smooth level curve: each level needs progressively more XP.
    return levelFromXp(this.state.xp);
  }

  completeLesson(id, xp = 20) {
    if (this.state.completedLessons.includes(id)) return false;
    this.state.completedLessons.push(id);
    this.state.xp += xp;
    this.touchStreak();
    this.persist();
    return true;
  }

  completeMission(id, xp = 60) {
    if (this.state.completedMissions.includes(id)) return false;
    this.state.completedMissions.push(id);
    this.state.xp += xp;
    this.touchStreak();
    this.persist();
    return true;
  }

  completeModule(id) {
    if (!this.state.completedModules.includes(id)) {
      this.state.completedModules.push(id);
      this.persist();
    }
  }

  recordQuiz(moduleId, score) {
    const best = this.state.quizScores[moduleId] || 0;
    if (score > best) {
      this.state.quizScores[moduleId] = score;
      this.persist();
    }
  }

  masterShortcut(id, xp = 5) {
    if (this.state.shortcutsMastered.includes(id)) return false;
    this.state.shortcutsMastered.push(id);
    this.state.xp += xp;
    this.persist();
    return true;
  }

  solveError(id, xp = 30) {
    if (this.state.errorsSolved.includes(id)) return false;
    this.state.errorsSolved.push(id);
    this.state.xp += xp;
    this.touchStreak();
    this.persist();
    return true;
  }

  awardBadge(id) {
    if (this.state.badges.includes(id)) return false;
    this.state.badges.push(id);
    this.persist();
    return true;
  }

  recordBattle(id, score) {
    const best = this.state.battleHighScores[id] || 0;
    if (score > best) {
      this.state.battleHighScores[id] = score;
      this.persist();
    }
    return score > best;
  }

  recordMistake(category, detail = {}) {
    if (!category) return;
    const now = new Date().toISOString();
    const current = this.state.learning.mistakes[category] || { count: 0, lastSeen: null, examples: [] };
    const example = {
      command: detail.command || '',
      message: detail.message || '',
      context: detail.context || '',
      date: now,
    };
    current.count += 1;
    current.lastSeen = now;
    current.examples = [example, ...(current.examples || [])].slice(0, 5);
    this.state.learning.mistakes[category] = current;
    this.state.learning.history = [{ category, ...example }, ...this.state.learning.history].slice(0, 80);
    this.persist();
  }

  recordHint(contextId, level = 1) {
    if (!contextId) return;
    const now = new Date().toISOString();
    const current = this.state.learning.hints[contextId] || { count: 0, deepest: 0, lastUsed: null };
    current.count += 1;
    current.deepest = Math.max(current.deepest || 0, level);
    current.lastUsed = now;
    this.state.learning.hints[contextId] = current;
    this.persist();
  }

  rememberCommand(command) {
    const line = String(command || '').trim();
    if (!line) return;
    const history = this.state.learning.shellHistory.filter((item) => item !== line);
    history.push(line);
    this.state.learning.shellHistory = history.slice(-60);
    this.persist();
  }

  exportProgress() {
    this.state.learning.exports += 1;
    this.persist();
    return JSON.stringify({
      app: 'CLI Academy',
      exportedAt: new Date().toISOString(),
      state: this.state,
    }, null, 2);
  }

  importProgress(payload) {
    const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
    const incoming = parsed?.state || parsed;
    if (!incoming || typeof incoming !== 'object') {
      throw new Error('This file does not look like CLI Academy progress data.');
    }
    const next = normalizeState(incoming);
    next.learning.imports = (next.learning.imports || 0) + 1;
    this.state = next;
    this.touchStreak();
    this.persist();
    return true;
  }

  /** Update daily streak based on calendar days. */
  touchStreak() {
    const today = new Date().toDateString();
    const last = this.state.streak.lastActive;
    if (last === today) return;
    if (last) {
      const diff = Math.round((Date.now() - new Date(last).getTime()) / 86400000);
      this.state.streak.count = diff === 1 ? this.state.streak.count + 1 : 1;
    } else {
      this.state.streak.count = 1;
    }
    this.state.streak.lastActive = today;
  }

  reset() {
    this.state = normalizeState(null);
    this.persist();
  }
}

function normalizeState(saved) {
  const base = structuredClone(DEFAULT_STATE);
  const state = { ...base, ...(saved || {}) };
  state.version = DEFAULT_STATE.version;
  state.streak = { ...base.streak, ...(state.streak || {}) };
  state.quizScores = { ...base.quizScores, ...(state.quizScores || {}) };
  state.battleHighScores = { ...base.battleHighScores, ...(state.battleHighScores || {}) };
  state.learning = { ...base.learning, ...(state.learning || {}) };
  state.learning.mistakes = { ...base.learning.mistakes, ...(state.learning.mistakes || {}) };
  state.learning.hints = { ...base.learning.hints, ...(state.learning.hints || {}) };
  state.learning.history = Array.isArray(state.learning.history) ? state.learning.history : [];
  state.learning.shellHistory = Array.isArray(state.learning.shellHistory) ? state.learning.shellHistory : [];

  for (const key of ['completedLessons', 'completedMissions', 'completedModules', 'shortcutsMastered', 'errorsSolved', 'badges']) {
    state[key] = Array.isArray(state[key]) ? state[key] : [];
  }

  return state;
}

// Level thresholds — cumulative XP needed. Exposed for progress bars.
export function levelFromXp(xp) {
  let level = 1;
  let need = 100;
  let acc = 0;
  while (xp >= acc + need) {
    acc += need;
    level += 1;
    need = Math.round(need * 1.35);
  }
  return { level, currentInLevel: xp - acc, neededForNext: need, floor: acc };
}

export const store = new Store();
