// errors.js — troubleshooting lab scenarios. Each error shows realistic
// terminal output, explains the cause, and asks the learner to pick / type the
// correct fix. `solutions` are accepted command substrings (lowercased).

export const errors = [
  {
    id: 'command-not-found',
    title: 'command not found',
    severity: 'common',
    scenario: [
      { text: '$ gti status', type: 'input' },
      { text: 'zsh: command not found: gti', type: 'error' },
    ],
    cause:
      'The shell could not find a program named "gti". Almost always this is a typo, or the tool is not installed / not on your PATH.',
    question: 'You meant to check your Git status. What should you type?',
    options: ['git status', 'gti status --force', 'install gti', 'sudo gti status'],
    answer: 'git status',
    explanation:
      '"gti" is a typo of "git". The shell reads the first word as the program name; if no such program exists on your PATH you get "command not found". Fix the spelling.',
    prevention: 'Slow down and use Tab completion — it only completes real commands.',
  },
  {
    id: 'permission-denied',
    title: 'permission denied',
    severity: 'common',
    scenario: [
      { text: '$ ./deploy.sh', type: 'input' },
      { text: 'zsh: permission denied: ./deploy.sh', type: 'error' },
    ],
    cause:
      'The file exists but is not marked as executable. The operating system refuses to run a file that lacks the "execute" permission bit.',
    question: 'How do you make the script runnable?',
    options: ['chmod +x deploy.sh', 'rm deploy.sh', 'cd deploy.sh', 'mkdir deploy.sh'],
    answer: 'chmod +x deploy.sh',
    explanation:
      'chmod +x adds the execute permission to the file, after which ./deploy.sh will run. "permission denied" means the OS blocked the action because of file permissions.',
    prevention: 'Check permissions with ls -l (look for the x bits).',
  },
  {
    id: 'path-not-found',
    title: 'no such file or directory',
    severity: 'common',
    scenario: [
      { text: '$ cd projcts', type: 'input' },
      { text: 'cd: no such file or directory: projcts', type: 'error' },
    ],
    cause:
      'You tried to move into a folder that does not exist at this location — usually a typo or you are in the wrong directory.',
    question: 'What is the safest first step to debug this?',
    options: ['ls', 'rm -rf .', 'cd ..', 'sudo cd projcts'],
    answer: 'ls',
    explanation:
      'Run ls to list what is actually here. You will probably see "projects" (no missing letter). Paths are case-sensitive on macOS/Linux, so capitalisation matters too.',
    prevention: 'Use Tab completion so you never mistype a folder name.',
  },
  {
    id: 'npm-not-recognized',
    title: 'npm: command not found',
    severity: 'setup',
    scenario: [
      { text: '$ npm install', type: 'input' },
      { text: "zsh: command not found: npm", type: 'error' },
    ],
    cause:
      'Node.js (which ships npm) is not installed, or its install location is not on your PATH. The shell genuinely cannot find npm.',
    question: 'What is the correct fix?',
    options: ['Install Node.js (which includes npm)', 'npm install npm', 'chmod +x npm', 'git init'],
    answer: 'Install Node.js (which includes npm)',
    explanation:
      'npm comes bundled with Node.js. Install Node from nodejs.org or via a version manager (nvm/fnm), then restart your terminal so the new PATH takes effect.',
    prevention: 'After installing, run `node -v` and `npm -v` to confirm both are on PATH.',
  },
  {
    id: 'git-not-recognized',
    title: 'git: command not found',
    severity: 'setup',
    scenario: [
      { text: '$ git status', type: 'input' },
      { text: "zsh: command not found: git", type: 'error' },
    ],
    cause: 'Git is not installed or not on your PATH.',
    question: 'On macOS, what is a quick way to get Git?',
    options: ['xcode-select --install', 'git install git', 'npm install git', 'rm -rf git'],
    answer: 'xcode-select --install',
    explanation:
      'On macOS, `xcode-select --install` installs the Command Line Tools which include Git. You can also use Homebrew (`brew install git`). On Windows, install Git for Windows.',
    prevention: 'Verify with `git --version` after installing.',
  },
  {
    id: 'port-in-use',
    title: 'port already in use',
    severity: 'dev',
    scenario: [
      { text: '$ npm run dev', type: 'input' },
      { text: 'Error: listen EADDRINUSE: address already in use :::5173', type: 'error' },
    ],
    cause:
      'Another process is already listening on that port (5173). Often it is a previous dev server you forgot to stop.',
    question: 'Which approach resolves it?',
    options: [
      'Stop the other process (or run on a different port)',
      'Reinstall Node',
      'Delete package.json',
      'Run npm run dev twice',
    ],
    answer: 'Stop the other process (or run on a different port)',
    explanation:
      'Find the process using the port (lsof -i :5173 on macOS, then kill <PID>) or start your server on another port (e.g. --port 3000). EADDRINUSE literally means the address/port is taken.',
    prevention: 'Always stop dev servers with Ctrl+C before starting a new one.',
  },
  {
    id: 'merge-conflict',
    title: 'merge conflict',
    severity: 'git',
    scenario: [
      { text: '$ git merge feature', type: 'input' },
      { text: 'Auto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and commit the result.', type: 'error' },
    ],
    cause:
      'Two branches changed the same lines, so Git cannot decide which version wins and asks you to choose.',
    question: 'What do you do?',
    options: [
      'Edit the file to resolve <<<< markers, then git add + git commit',
      'Delete the repository',
      'Run git merge --force',
      'Ignore it and keep coding',
    ],
    answer: 'Edit the file to resolve <<<< markers, then git add + git commit',
    explanation:
      'Open the conflicted file, find the <<<<<<<, =======, >>>>>>> markers, keep the correct code, remove the markers, then stage (git add) and commit to finish the merge.',
    prevention: 'Pull often and keep branches small to minimise overlapping edits.',
  },
];
