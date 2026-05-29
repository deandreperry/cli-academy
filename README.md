# CLI Academy

An interactive, frontend-only platform that teaches complete beginners how to use the
terminal and command line on macOS, Windows and Linux — from "what is a shell?" all the
way to Git, Node.js and professional developer workflows.

Built with **vanilla HTML, CSS and JavaScript** (ES modules). No frameworks, no build
step, no backend. All progress is stored in `localStorage`.

## Running locally

ES modules must be served over HTTP (opening `index.html` via `file://` will not work).
Start any static server from the project root:

```bash
python3 -m http.server 4173
# then open http://localhost:4173
```

(or `npx serve`, or the VS Code "Live Server" extension.)

## Features

| Section | What it does |
| --- | --- |
| **Onboarding** | Pick your OS + learner profile; commands adapt across the whole app. |
| **Learning Roadmap** | 12 modules across Beginner → Intermediate → Advanced → Professional. |
| **Lessons** | Mixed content: explanations, platform-aware command demos, live "try it" terminals, and inline quizzes. |
| **Terminal Simulator** | A real command interpreter over a virtual filesystem (`cd`, `ls -la`, `mkdir`, `touch`, `rm`, `cp`, `mv`, `cat`, `grep`, `chmod`, `git`, pipes, redirection, `&&`, history, Tab-completion). |
| **Filesystem Explorer** | Split view — a folder tree that updates live as you type commands. |
| **Guided Missions** | Multi-step real-world challenges with automatic validation, progressive hints, and adaptive review recommendations. |
| **Command Battles** | Timed speed/efficiency/debugging challenges with XP and scoring. |
| **Git Academy** | A Git cheat-sheet guide + visual simulator for config, clone/init, add/commit, branches, remotes, sync, clearing, reset and recovery. |
| **Node.js Academy** | node/npm/npx explained, annotated `package.json`, simulated npm console. |
| **Command Reference** | Searchable database with syntax, examples, platform variants and pitfalls. |
| **Terminology** | Searchable glossary with definitions, examples and visuals. |
| **Troubleshooting Lab** | Diagnose & fix realistic errors (command not found, permission denied, EADDRINUSE, merge conflicts…). |
| **Shortcut Academy** | Learn + live-practice keyboard shortcuts (terminal, VS Code, Git). |
| **Developer Workflows** | Step-by-step real workflows for each platform. |
| **Progress & Badges** | XP, levels, streaks, completion tracking, achievements, import/export, and downloadable progress cards. |
| **Certification** | 50-question assessment + practical exercise + printable certificate. |
| **Global Search** | ⌘K / Ctrl-K palette across everything. |

Plus: offline PWA install support, 5 themes (Dark, Light, Developer, Terminal Green, Terminal Amber), full keyboard
navigation, screen-reader live regions, reduced-motion & high-contrast support, and a
responsive desktop-first layout.

## Architecture

```
index.html
css/
  theme.css        # design tokens + the 5 themes (+ a11y modes)
  base.css         # reset, typography, primitives
  layout.css       # app shell, sidebar, topbar, onboarding, responsive
  components.css    # every reusable component + view styles
data/              # pure content modules (commands, terminology, modules,
                   # shortcuts, errors, missions, workflows, certification, badges)
js/
  app.js           # entry: shell layout, routes, theme/a11y, palette
  core/
    dom.js         # tiny DOM helpers + a11y announcer
    store.js       # state + localStorage (swappable persistence adapter)
    router.js      # hash router
    filesystem.js  # virtual filesystem
    shell.js       # command interpreter (POSIX + cmd + PowerShell aliases)
    adaptive.js    # local mistake tracking + review recommendations
    search.js      # global search index
    gamify.js      # XP + badge side-effects
  components/
    terminal.js    # reusable interactive terminal widget
    ui.js          # shared view builders (cards, buttons, tabs, toasts…)
    palette.js     # ⌘K search palette
  views/           # one module per page
```

### Future-ready

The store uses a pluggable persistence **adapter**, so `localStorage` can be swapped for
a remote API (user accounts, leaderboards, multi-user challenges) without touching
consumers. Content lives in declarative `data/` modules, making it straightforward to add
lesson authoring, a course marketplace, or community challenges later. Views are
decoupled through the router, and the terminal/filesystem engine is reusable enough to be
backed by a real container in a future version.
