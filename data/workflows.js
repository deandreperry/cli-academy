// workflows.js — real developer workflows, explained step by step with
// platform variants.

export const workflows = [
  {
    id: 'new-vite-project',
    title: 'Create a New Frontend Project (Vite)',
    icon: '⚡',
    summary: 'Scaffold, install and run a modern frontend app from scratch.',
    steps: [
      { cmd: { mac: 'mkdir my-app', windows: 'mkdir my-app', powershell: 'mkdir my-app' }, explain: 'Create a folder to hold the project.' },
      { cmd: { mac: 'cd my-app', windows: 'cd my-app', powershell: 'cd my-app' }, explain: 'Move into it so following commands run in the right place.' },
      { cmd: { mac: 'npm create vite@latest .', windows: 'npm create vite@latest .', powershell: 'npm create vite@latest .' }, explain: 'Scaffold a Vite project in the current folder. Pick a framework when prompted.' },
      { cmd: { mac: 'npm install', windows: 'npm install', powershell: 'npm install' }, explain: 'Download all dependencies into node_modules.' },
      { cmd: { mac: 'npm run dev', windows: 'npm run dev', powershell: 'npm run dev' }, explain: 'Start the dev server. Open the printed localhost URL in your browser.' },
    ],
  },
  {
    id: 'clone-and-run',
    title: 'Clone and Run a Teammate’s Project',
    icon: '🤝',
    summary: 'Get someone else’s repo running locally.',
    steps: [
      { cmd: { mac: 'git clone <url>', windows: 'git clone <url>', powershell: 'git clone <url>' }, explain: 'Download the repository and its full history.' },
      { cmd: { mac: 'cd project-name', windows: 'cd project-name', powershell: 'cd project-name' }, explain: 'Enter the freshly cloned folder.' },
      { cmd: { mac: 'npm install', windows: 'npm install', powershell: 'npm install' }, explain: 'Install the exact dependencies recorded in package.json.' },
      { cmd: { mac: 'npm run dev', windows: 'npm run dev', powershell: 'npm run dev' }, explain: 'Run it. Check the README for project-specific scripts.' },
    ],
  },
  {
    id: 'daily-git',
    title: 'Daily Git Routine',
    icon: '🔄',
    summary: 'The save-and-share loop developers run many times a day.',
    steps: [
      { cmd: { mac: 'git pull', windows: 'git pull', powershell: 'git pull' }, explain: 'Fetch and merge the latest changes before you start.' },
      { cmd: { mac: 'git status', windows: 'git status', powershell: 'git status' }, explain: 'See what you have changed.' },
      { cmd: { mac: 'git add .', windows: 'git add .', powershell: 'git add .' }, explain: 'Stage all your changes for the next commit.' },
      { cmd: { mac: 'git commit -m "describe change"', windows: 'git commit -m "describe change"', powershell: 'git commit -m "describe change"' }, explain: 'Record a snapshot with a clear message.' },
      { cmd: { mac: 'git push', windows: 'git push', powershell: 'git push' }, explain: 'Upload your commits to the shared remote (e.g. GitHub).' },
    ],
  },
];
