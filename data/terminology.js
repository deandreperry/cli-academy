// terminology.js — searchable glossary of command-line concepts.

export const terminology = [
  {
    id: 'terminal',
    term: 'Terminal',
    short: 'The window/app where you type commands.',
    definition:
      'A terminal is the application that gives you a text interface to your computer. On macOS it is Terminal.app or iTerm; on Windows it is Windows Terminal, Command Prompt or PowerShell. It displays a prompt, accepts what you type, and shows the output.',
    example: 'Opening Terminal.app and seeing  jane@macbook ~ %',
    visual: 'You ── type ──▶ [ Terminal window ] ── shows ──▶ output',
    related: ['shell', 'cli', 'prompt'],
  },
  {
    id: 'shell',
    term: 'Shell',
    short: 'The program that interprets your commands.',
    definition:
      'The shell is the program running inside the terminal that reads your commands and decides what to do. Common shells are bash, zsh (the macOS default) and PowerShell. The terminal is the window; the shell is the brain inside it.',
    example: 'zsh is the default shell on modern macOS; cmd.exe is a classic Windows shell.',
    visual: 'Terminal (window)  ⊃  Shell (zsh / bash / PowerShell)  ⊃  your commands',
    related: ['terminal', 'cli', 'environment-variable'],
  },
  {
    id: 'cli',
    term: 'CLI',
    short: 'Command-Line Interface — controlling software by typing.',
    definition:
      'A Command-Line Interface lets you operate a program by typing text commands instead of clicking buttons (which would be a GUI — Graphical User Interface). CLIs are fast, scriptable and precise.',
    example: 'git, npm and docker are all controlled through their CLIs.',
    visual: 'GUI = click buttons 🖱️   |   CLI = type commands ⌨️',
    related: ['terminal', 'shell'],
  },
  {
    id: 'directory',
    term: 'Directory',
    short: 'Another word for a folder.',
    definition:
      'A directory is simply a folder — a container that holds files and other directories. "Directory" is the term used in the command line; "folder" is the term used in graphical file browsers. They mean the same thing.',
    example: 'The Documents directory holds your documents.',
    visual: '📁 projects/  ├── 📁 src/   └── 📄 README.md',
    related: ['file-system', 'path', 'root'],
  },
  {
    id: 'file-system',
    term: 'File System',
    short: 'How files and folders are organised on disk.',
    definition:
      'The file system is the tree-shaped structure your operating system uses to store and organise files. Everything starts at the root and branches downward into directories and files.',
    example: '/Users/jane/Documents/resume.txt is a path through the file system.',
    visual: '/ (root)\n└── Users\n    └── jane\n        └── Documents',
    related: ['directory', 'path', 'root', 'home-directory'],
  },
  {
    id: 'path',
    term: 'Path',
    short: 'The address of a file or folder.',
    definition:
      'A path describes where something lives in the file system. An absolute path starts from the root (/Users/jane/file.txt). A relative path starts from where you currently are (../images/logo.png).',
    example: 'Absolute: /Users/jane/notes.txt  •  Relative: notes.txt',
    visual: 'Absolute  → / ... full address\nRelative  → starts from current directory',
    related: ['directory', 'root', 'home-directory'],
  },
  {
    id: 'root',
    term: 'Root',
    short: 'The very top of the file system (/).',
    definition:
      'Root has two meanings: (1) the top-level directory of the file system, written as /, from which everything branches; and (2) the all-powerful administrator user account on Unix systems.',
    example: 'cd / takes you to the root directory.',
    visual: '/ ← everything lives below this single root',
    related: ['file-system', 'path', 'permissions'],
  },
  {
    id: 'home-directory',
    term: 'Home Directory',
    short: 'Your personal folder, shortcut: ~',
    definition:
      'Your home directory is your personal space in the file system, where your Desktop, Documents and Downloads live. The tilde ~ is a shortcut for it.',
    example: 'cd ~ or cd $HOME takes you home. On macOS: /Users/jane',
    visual: '~  ≡  /Users/jane (mac)  ≡  C:\\Users\\jane (windows)',
    related: ['path', 'directory', 'environment-variable'],
  },
  {
    id: 'environment-variable',
    term: 'Environment Variable',
    short: 'A named value the shell remembers.',
    definition:
      'Environment variables are named values available to programs you run, such as PATH (where to find commands), HOME (your home directory) or API keys. They configure how programs behave.',
    example: 'echo $HOME prints your home path. PATH tells the shell where commands live.',
    visual: 'PATH=/usr/bin:/usr/local/bin   HOME=/Users/jane',
    related: ['shell', 'home-directory'],
  },
  {
    id: 'package-manager',
    term: 'Package Manager',
    short: 'A tool that installs and updates software.',
    definition:
      'A package manager downloads, installs and manages software libraries and their dependencies. npm and pnpm manage JavaScript packages; Homebrew (brew) manages macOS apps; winget and Chocolatey manage Windows software.',
    example: 'npm install react  •  brew install node  •  winget install Git.Git',
    visual: 'package.json ──▶ [ npm ] ──▶ node_modules/',
    related: ['repository', 'runtime'],
  },
  {
    id: 'repository',
    term: 'Repository',
    short: 'A project tracked by version control (Git).',
    definition:
      'A repository (or "repo") is a project folder whose entire history is tracked by Git. It contains your files plus a hidden .git folder recording every change ever committed.',
    example: 'git init creates a repo; GitHub hosts repos online.',
    visual: 'project/  +  .git/  =  repository',
    related: ['branch', 'package-manager'],
  },
  {
    id: 'branch',
    term: 'Branch',
    short: 'A parallel line of development in Git.',
    definition:
      'A branch is an independent line of work in a Git repository. You can create a branch to develop a feature without affecting the main code, then merge it back when ready.',
    example: 'git branch feature-login  then  git merge feature-login',
    visual: 'main ●──●──●──────●\n           \\        /\nfeature     ●──●──●',
    related: ['repository'],
  },
  {
    id: 'runtime',
    term: 'Runtime',
    short: 'The environment that executes your code.',
    definition:
      'A runtime is the software that runs your program. Node.js is a JavaScript runtime that lets you run JS outside the browser. The browser itself is also a JavaScript runtime.',
    example: 'node app.js runs app.js using the Node.js runtime.',
    visual: 'your code  ──▶  [ Node.js runtime ]  ──▶  output',
    related: ['compiler', 'package-manager'],
  },
  {
    id: 'compiler',
    term: 'Compiler',
    short: 'Translates source code into runnable code.',
    definition:
      'A compiler transforms human-readable source code into a form a computer (or another tool) can run. In frontend work, tools like Babel, TypeScript (tsc) and Vite compile/transpile modern code into browser-compatible JavaScript.',
    example: 'tsc compiles TypeScript (.ts) into JavaScript (.js).',
    visual: 'app.ts  ──[ compiler ]──▶  app.js',
    related: ['runtime'],
  },
  {
    id: 'prompt',
    term: 'Prompt',
    short: 'The text inviting you to type a command.',
    definition:
      'The prompt is the text the shell prints before your cursor, signalling it is ready for input. It often shows your username, machine and current directory, ending in a symbol like % or $ (Unix) or > (Windows).',
    example: 'jane@macbook ~/projects %  ← everything before the cursor is the prompt',
    visual: 'user@host  current-dir  %  ▏',
    related: ['shell', 'terminal'],
  },
  {
    id: 'flag',
    term: 'Flag / Option',
    short: 'A modifier that changes how a command behaves.',
    definition:
      'Flags (also called options or switches) customise a command. Short flags use one dash (-a); long flags use two (--all). You can often combine short flags: -la means -l -a.',
    example: 'ls -la  →  -l (long format) + -a (show hidden)',
    visual: 'command  -short  --long-option  argument',
    related: ['cli'],
  },
];
