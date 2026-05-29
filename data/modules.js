// modules.js — the learning roadmap. Four tiers, twelve modules, each with
// lessons made of renderable content blocks. Block types:
//   text    { html }
//   note    { html }            -> highlighted aside
//   command { task, mac, windows, powershell, explain }
//   try     { instruction, check }  -> interactive terminal step (check = fn(shell))
//   quiz    { q, options, answer, explain }

export const tiers = [
  { id: 'beginner', name: 'Beginner', color: '#34d399', desc: 'Start from absolute zero.' },
  { id: 'intermediate', name: 'Intermediate', color: '#60a5fa', desc: 'Move and manage files confidently.' },
  { id: 'advanced', name: 'Advanced', color: '#a78bfa', desc: 'Tools developers use every day.' },
  { id: 'professional', name: 'Professional', color: '#f59e0b', desc: 'Real workflows and automation.' },
];

export const modules = [
  {
    id: 1,
    tier: 'beginner',
    title: 'Introduction to the Terminal',
    icon: '🖥️',
    summary: 'What the terminal, shell and CLI actually are — and why they matter.',
    lessons: [
      {
        id: '1-1',
        title: 'What is a terminal?',
        blocks: [
          { type: 'text', html: 'The <strong>terminal</strong> is just an app — a window where you type instructions to your computer as text, instead of clicking buttons. Think of it as texting your computer directly.' },
          { type: 'text', html: 'Three words get mixed up a lot. Let’s pin them down:' },
          { type: 'note', html: '<strong>Terminal</strong> = the window.<br><strong>Shell</strong> = the program inside it that understands your commands (zsh, bash, PowerShell).<br><strong>CLI</strong> = "command-line interface", the general idea of controlling software by typing.' },
          { type: 'text', html: 'Every line begins with a <strong>prompt</strong> — some text ending in a symbol like <code>%</code>, <code>$</code> or <code>></code> — telling you the shell is ready for input.' },
          { type: 'quiz', q: 'Which one is the program that interprets your commands?', options: ['The terminal', 'The shell', 'The monitor', 'The keyboard'], answer: 1, explain: 'The shell (zsh, bash, PowerShell) reads and interprets what you type. The terminal is just the window it runs in.' },
        ],
      },
      {
        id: '1-2',
        title: 'Opening your terminal',
        blocks: [
          { type: 'command', task: 'Print your current location to prove the shell is listening', mac: 'pwd', windows: 'cd', powershell: 'Get-Location', explain: 'pwd = "print working directory". It shows where you currently are in the file system.' },
          { type: 'text', html: 'On macOS press <kbd>Cmd</kbd>+<kbd>Space</kbd>, type "Terminal", and hit Enter. On Windows, open "Windows Terminal" or "PowerShell" from the Start menu.' },
          { type: 'try', instruction: 'In the practice terminal below, type <code>pwd</code> and press Enter.', check: (s) => s.history.includes('pwd') },
        ],
      },
      {
        id: '1-3',
        title: 'Your first commands',
        blocks: [
          { type: 'text', html: 'A command is one word (the program) optionally followed by <strong>arguments</strong> and <strong>flags</strong>. Example: <code>ls -la projects</code> — <code>ls</code> is the command, <code>-la</code> are flags, <code>projects</code> is an argument.' },
          { type: 'command', task: 'See who you are logged in as', mac: 'whoami', windows: 'whoami', powershell: 'whoami', explain: 'A harmless command that prints your username — great for a first test.' },
          { type: 'try', instruction: 'Type <code>whoami</code> and press Enter.', check: (s) => s.history.includes('whoami') },
          { type: 'quiz', q: 'In <code>ls -la projects</code>, what is <code>-la</code>?', options: ['The command', 'An argument', 'Flags / options', 'A file name'], answer: 2, explain: 'Flags (also called options) modify how a command behaves. -l = long format, -a = include hidden files.' },
        ],
      },
    ],
  },
  {
    id: 2,
    tier: 'beginner',
    title: 'Files and Folders',
    icon: '📁',
    summary: 'How the file system is organised and how to look around it.',
    lessons: [
      {
        id: '2-1',
        title: 'The file system tree',
        blocks: [
          { type: 'text', html: 'Your computer stores everything in a <strong>tree</strong> that starts at the <strong>root</strong> (<code>/</code> on Mac/Linux, <code>C:\\</code> on Windows) and branches into folders (also called <strong>directories</strong>) and files.' },
          { type: 'note', html: 'A <strong>directory</strong> and a <strong>folder</strong> are the same thing. "Directory" is the command-line word; "folder" is the graphical one.' },
          { type: 'text', html: 'Your personal space is the <strong>home directory</strong>, shortcut <code>~</code>. It holds Desktop, Documents and Downloads.' },
        ],
      },
      {
        id: '2-2',
        title: 'Listing what is there',
        blocks: [
          { type: 'command', task: 'List the files in the current folder', mac: 'ls', windows: 'dir', powershell: 'Get-ChildItem', explain: 'ls shows visible files and folders. Add -a to reveal hidden "dotfiles" like .zshrc.' },
          { type: 'try', instruction: 'Type <code>ls</code> to see what is in your home folder.', check: (s) => s.history.some((h) => h.trim().startsWith('ls') || h.trim().startsWith('dir')) },
          { type: 'command', task: 'Show hidden files too, in detailed format', mac: 'ls -la', windows: 'dir /a', powershell: 'Get-ChildItem -Force', explain: 'The -a flag shows hidden files; -l shows a detailed long listing with permissions and sizes.' },
          { type: 'quiz', q: 'Why might a file you know exists not show up with plain <code>ls</code>?', options: ['It is hidden (name starts with a dot)', 'ls is broken', 'The file was deleted', 'You need admin rights'], answer: 0, explain: 'Files whose names start with a dot are hidden by default. Use ls -a to reveal them.' },
        ],
      },
    ],
  },
  {
    id: 3,
    tier: 'beginner',
    title: 'Navigation',
    icon: '🧭',
    summary: 'Move around the file system with confidence using cd and paths.',
    lessons: [
      {
        id: '3-1',
        title: 'Moving with cd',
        blocks: [
          { type: 'command', task: 'Move into a folder', mac: 'cd Documents', windows: 'cd Documents', powershell: 'Set-Location Documents', explain: 'cd = "change directory". It moves you into the named folder.' },
          { type: 'command', task: 'Go back up one level', mac: 'cd ..', windows: 'cd ..', powershell: 'cd ..', explain: '.. means "the parent directory". One dot (.) means "right here".' },
          { type: 'try', instruction: 'Run <code>cd Documents</code> then <code>pwd</code> to confirm you moved.', check: (s) => s.fs.cwd.name === 'Documents' },
        ],
      },
      {
        id: '3-2',
        title: 'Absolute vs relative paths',
        blocks: [
          { type: 'text', html: 'An <strong>absolute path</strong> starts at the root and is unambiguous: <code>/Users/jane/Documents</code>. A <strong>relative path</strong> is read from where you currently are: <code>Documents/notes</code>.' },
          { type: 'note', html: 'Shortcuts: <code>~</code> = home, <code>.</code> = here, <code>..</code> = up one level, <code>cd -</code> = the previous directory.' },
          { type: 'try', instruction: 'Jump home from anywhere with <code>cd ~</code>.', check: (s) => s.history.some((h) => h.trim() === 'cd ~' || h.trim() === 'cd') },
          { type: 'quiz', q: 'Which path is absolute?', options: ['../images', 'Documents/cv.pdf', '/Users/jane/cv.pdf', './cv.pdf'], answer: 2, explain: 'Absolute paths start at the root with a leading /. The others are all relative to the current directory.' },
        ],
      },
    ],
  },
  {
    id: 4,
    tier: 'beginner',
    title: 'Creating Files',
    icon: '✏️',
    summary: 'Make folders and files from the command line.',
    lessons: [
      {
        id: '4-1',
        title: 'Making folders and files',
        blocks: [
          { type: 'command', task: 'Create a folder', mac: 'mkdir project', windows: 'mkdir project', powershell: 'New-Item -ItemType Directory project', explain: 'mkdir = "make directory". Add -p to create nested parents at once.' },
          { type: 'command', task: 'Create an empty file', mac: 'touch index.html', windows: 'type nul > index.html', powershell: 'New-Item index.html', explain: 'touch creates an empty file instantly (or updates its timestamp if it exists).' },
          { type: 'try', instruction: 'Create a folder called <code>site</code>, enter it, and create <code>index.html</code>.', check: (s) => { const d = s.fs.resolve('~/site') || s.fs.resolve('site'); return !!d && d.type === 'dir' && d.children.has('index.html'); } },
        ],
      },
      {
        id: '4-2',
        title: 'Writing content with echo',
        blocks: [
          { type: 'command', task: 'Write text into a file', mac: 'echo "# Hello" > README.md', windows: 'echo # Hello > README.md', powershell: 'Set-Content README.md "# Hello"', explain: 'echo prints text; > redirects that text into a file (overwriting it). Use >> to append instead.' },
          { type: 'try', instruction: 'Run <code>echo "hello" > note.txt</code> then <code>cat note.txt</code>.', check: (s) => { const f = s.fs.resolve('note.txt'); return f && f.type === 'file' && f.content.includes('hello'); } },
        ],
      },
    ],
  },
  {
    id: 5,
    tier: 'intermediate',
    title: 'Deleting & Moving Files',
    icon: '🗑️',
    summary: 'Copy, move, rename and safely delete — the dangerous commands.',
    lessons: [
      {
        id: '5-1',
        title: 'Copy, move and rename',
        blocks: [
          { type: 'command', task: 'Copy a file', mac: 'cp a.txt b.txt', windows: 'copy a.txt b.txt', powershell: 'Copy-Item a.txt b.txt', explain: 'cp duplicates a file. Use -r to copy a whole folder.' },
          { type: 'command', task: 'Rename or move a file', mac: 'mv old.txt new.txt', windows: 'ren old.txt new.txt', powershell: 'Rename-Item old.txt new.txt', explain: 'mv moves a file — or renames it if the destination is a new name in the same folder.' },
          { type: 'try', instruction: 'Create <code>draft.txt</code>, then rename it to <code>final.txt</code> with <code>mv</code>.', check: (s) => !!s.fs.resolve('final.txt') },
        ],
      },
      {
        id: '5-2',
        title: 'Deleting safely',
        blocks: [
          { type: 'note', html: '⚠️ <strong>rm is permanent.</strong> There is no Trash on the command line. Always read the path twice before pressing Enter.' },
          { type: 'command', task: 'Delete a file', mac: 'rm file.txt', windows: 'del file.txt', powershell: 'Remove-Item file.txt', explain: 'rm removes a file. To remove a folder and its contents, use rm -r.' },
          { type: 'quiz', q: 'What does the -r flag add to rm?', options: ['Recursive — deletes folders and contents', 'Restore', 'Rename', 'Read-only'], answer: 0, explain: 'rm -r deletes a directory and everything inside it, recursively. Combined with -f it skips all prompts — handle with care.' },
        ],
      },
    ],
  },
  {
    id: 6,
    tier: 'intermediate',
    title: 'Permissions',
    icon: '🔐',
    summary: 'Why "permission denied" happens and how to fix it.',
    lessons: [
      {
        id: '6-1',
        title: 'Reading permissions',
        blocks: [
          { type: 'text', html: 'Run <code>ls -l</code> and each line begins with something like <code>-rwxr-xr-x</code>. Those letters are permissions: <strong>r</strong>ead, <strong>w</strong>rite, e<strong>x</strong>ecute — for the owner, the group, and everyone else.' },
          { type: 'command', task: 'See detailed permissions', mac: 'ls -l', windows: 'icacls .', powershell: 'Get-Acl', explain: 'The leftmost column shows the permission bits for each file.' },
        ],
      },
      {
        id: '6-2',
        title: 'Changing permissions',
        blocks: [
          { type: 'command', task: 'Make a script executable', mac: 'chmod +x script.sh', windows: '(scripts run via interpreter)', powershell: 'Set-ExecutionPolicy', explain: 'chmod +x adds execute permission so you can run ./script.sh.' },
          { type: 'quiz', q: 'You see "permission denied" running ./deploy.sh. Most likely fix?', options: ['chmod +x deploy.sh', 'rm deploy.sh', 'cd deploy.sh', 'restart computer'], answer: 0, explain: 'The file lacks execute permission. chmod +x grants it.' },
        ],
      },
    ],
  },
  {
    id: 7,
    tier: 'intermediate',
    title: 'Package Managers',
    icon: '📦',
    summary: 'Install software and libraries from the command line.',
    lessons: [
      {
        id: '7-1',
        title: 'What is a package manager?',
        blocks: [
          { type: 'text', html: 'A <strong>package manager</strong> downloads and installs software (and its dependencies) for you. For JavaScript that is <strong>npm</strong> / <strong>pnpm</strong>; for macOS apps, <strong>Homebrew</strong>; for Windows, <strong>winget</strong>.' },
          { type: 'command', task: 'Install a tool system-wide', mac: 'brew install node', windows: 'winget install OpenJS.NodeJS', powershell: 'winget install OpenJS.NodeJS', explain: 'Homebrew (brew) is the de-facto macOS package manager; winget ships with modern Windows.' },
        ],
      },
      {
        id: '7-2',
        title: 'Project dependencies',
        blocks: [
          { type: 'command', task: 'Install a project’s dependencies', mac: 'npm install', windows: 'npm install', powershell: 'npm install', explain: 'Reads package.json and downloads everything into node_modules.' },
          { type: 'quiz', q: 'Where does npm record a project’s dependencies?', options: ['package.json', 'node.exe', '.gitignore', 'README.md'], answer: 0, explain: 'package.json lists dependencies and scripts. npm install reads it to set up node_modules.' },
        ],
      },
    ],
  },
  {
    id: 8,
    tier: 'advanced',
    title: 'Git Fundamentals',
    icon: '🌿',
    summary: 'Track changes and collaborate with version control.',
    lessons: [
      {
        id: '8-1',
        title: 'The Git workflow',
        blocks: [
          { type: 'text', html: 'Git records snapshots of your project. The cycle is: <strong>edit → stage (git add) → commit (git commit) → push</strong>. The staging area lets you choose exactly what goes into each snapshot.' },
          { type: 'command', task: 'Start tracking a project', mac: 'git init', windows: 'git init', powershell: 'git init', explain: 'Creates a hidden .git folder that begins recording history.' },
          { type: 'command', task: 'Stage and commit changes', mac: 'git add . && git commit -m "first commit"', windows: 'git add . && git commit -m "first commit"', powershell: 'git add .; git commit -m "first commit"', explain: 'git add stages changes; git commit saves a snapshot with a message.' },
        ],
      },
      {
        id: '8-2',
        title: 'Branches',
        blocks: [
          { type: 'text', html: 'A <strong>branch</strong> is a parallel line of work. Build a feature on its own branch, then <strong>merge</strong> it back into main when ready.' },
          { type: 'command', task: 'Create and switch to a branch', mac: 'git checkout -b feature', windows: 'git checkout -b feature', powershell: 'git checkout -b feature', explain: 'Creates a new branch "feature" and switches to it in one step.' },
          { type: 'quiz', q: 'What does git commit do?', options: ['Saves a snapshot of staged changes', 'Uploads to GitHub', 'Deletes history', 'Creates a branch'], answer: 0, explain: 'Commit records staged changes into history. Uploading is git push.' },
        ],
      },
    ],
  },
  {
    id: 9,
    tier: 'advanced',
    title: 'Node.js Workflows',
    icon: '🟢',
    summary: 'Run JavaScript, manage scripts and dependencies.',
    lessons: [
      {
        id: '9-1',
        title: 'node, npm and npx',
        blocks: [
          { type: 'text', html: '<strong>node</strong> runs JavaScript files. <strong>npm</strong> installs packages and runs scripts. <strong>npx</strong> runs a package once without installing it globally.' },
          { type: 'command', task: 'Run a JavaScript file', mac: 'node app.js', windows: 'node app.js', powershell: 'node app.js', explain: 'Executes app.js with the Node.js runtime.' },
          { type: 'command', task: 'Run a script from package.json', mac: 'npm run dev', windows: 'npm run dev', powershell: 'npm run dev', explain: 'Runs the "dev" entry from the scripts section — usually starts a dev server.' },
        ],
      },
      {
        id: '9-2',
        title: 'Understanding package.json',
        blocks: [
          { type: 'text', html: '<code>dependencies</code> are needed to run the app; <code>devDependencies</code> are only needed while developing (test runners, bundlers). <code>scripts</code> are shortcuts you run with <code>npm run</code>.' },
          { type: 'quiz', q: 'Which runs a package once without a global install?', options: ['node', 'npx', 'npm install -g', 'pwd'], answer: 1, explain: 'npx downloads and runs a package on demand — great for one-off tools like create-vite.' },
        ],
      },
    ],
  },
  {
    id: 10,
    tier: 'advanced',
    title: 'Developer Automation',
    icon: '⚙️',
    summary: 'Chain commands and automate repetitive work.',
    lessons: [
      {
        id: '10-1',
        title: 'Chaining commands',
        blocks: [
          { type: 'text', html: 'Combine commands with <code>&&</code> (run next only if the previous succeeded). Example: <code>mkdir app && cd app && npm init -y</code>.' },
          { type: 'try', instruction: 'Run <code>mkdir app && cd app</code> in the terminal below.', check: (s) => s.fs.cwd.name === 'app' },
          { type: 'command', task: 'Redirect output to a file', mac: 'ls > files.txt', windows: 'dir > files.txt', powershell: 'Get-ChildItem > files.txt', explain: '> sends a command’s output into a file instead of the screen.' },
        ],
      },
    ],
  },
  {
    id: 11,
    tier: 'professional',
    title: 'Shell Scripting',
    icon: '📜',
    summary: 'Save sequences of commands as reusable scripts.',
    lessons: [
      {
        id: '11-1',
        title: 'Your first script',
        blocks: [
          { type: 'text', html: 'A shell script is just a text file of commands. Add a "shebang" first line — <code>#!/bin/bash</code> — make it executable with <code>chmod +x</code>, then run it with <code>./script.sh</code>.' },
          { type: 'command', task: 'Create and run a script', mac: 'echo "echo hello" > run.sh && chmod +x run.sh && ./run.sh', windows: '(use .bat or .ps1 files)', powershell: '"Write-Output hi" > run.ps1; ./run.ps1', explain: 'Scripts let you automate multi-step tasks into one command.' },
          { type: 'quiz', q: 'What is the purpose of #!/bin/bash at the top of a script?', options: ['It tells the OS which interpreter to use', 'It is a comment, ignored', 'It deletes the file', 'It installs bash'], answer: 0, explain: 'The shebang line tells the operating system which program should run the script.' },
        ],
      },
    ],
  },
  {
    id: 12,
    tier: 'professional',
    title: 'Professional Workflows',
    icon: '🚀',
    summary: 'Put it all together like a working developer.',
    lessons: [
      {
        id: '12-1',
        title: 'A day in the terminal',
        blocks: [
          { type: 'text', html: 'A typical session: <code>cd</code> into the project, <code>git pull</code> latest changes, <code>npm install</code> if dependencies changed, <code>npm run dev</code> to work, then <code>git add</code> / <code>commit</code> / <code>push</code> when done.' },
          { type: 'command', task: 'Spin up a brand-new project', mac: 'npm create vite@latest my-app && cd my-app && npm install && npm run dev', windows: 'npm create vite@latest my-app && cd my-app && npm install && npm run dev', powershell: 'npm create vite@latest my-app; cd my-app; npm install; npm run dev', explain: 'Scaffolds a modern frontend project, installs deps, and starts the dev server.' },
          { type: 'quiz', q: 'What is the usual first step after cloning a teammate’s repo?', options: ['npm install', 'rm -rf', 'git init', 'chmod 777'], answer: 0, explain: 'Run npm install to fetch the dependencies listed in package.json before running anything.' },
        ],
      },
    ],
  },
];

export function getModule(id) {
  return modules.find((m) => String(m.id) === String(id));
}

export function getLesson(lessonId) {
  for (const m of modules) {
    const l = m.lessons.find((x) => x.id === lessonId);
    if (l) return { module: m, lesson: l };
  }
  return null;
}

export function allLessons() {
  return modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id, moduleTitle: m.title })));
}
