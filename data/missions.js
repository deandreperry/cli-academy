// missions.js — guided real-world challenges. Each step validates against the
// live shell state via a check(shell) predicate, with progressive hints.

const hint = (concept, shape, exact) => [concept, shape, exact];

export const missions = [
  {
    id: 'portfolio',
    title: 'Build a Portfolio Project',
    icon: '🎨',
    difficulty: 'Beginner',
    xp: 80,
    brief: 'Scaffold the folder and files for a simple personal website.',
    steps: [
      { id: 's1', instruction: 'Create a folder called <code>portfolio</code>.', hint: hint('Folders are created with the make-directory command.', 'mkdir <folder-name>', 'mkdir portfolio'), check: (s) => !!findDir(s, 'portfolio') },
      { id: 's2', instruction: 'Move into the <code>portfolio</code> folder.', hint: hint('Changing folders uses cd followed by the folder name.', 'cd <folder-name>', 'cd portfolio'), check: (s) => s.fs.cwd.name === 'portfolio' },
      { id: 's3', instruction: 'Create <code>index.html</code>.', hint: hint('A blank file can be created with touch.', 'touch <file-name>', 'touch index.html'), check: (s) => s.fs.cwd.children?.has('index.html') },
      { id: 's4', instruction: 'Create <code>styles.css</code>.', hint: hint('This is another blank file in the current folder.', 'touch <file-name>', 'touch styles.css'), check: (s) => s.fs.cwd.children?.has('styles.css') },
      { id: 's5', instruction: 'Create <code>app.js</code>.', hint: hint('JavaScript belongs beside the HTML and CSS for this tiny site.', 'touch <file-name>', 'touch app.js'), check: (s) => s.fs.cwd.children?.has('app.js') },
    ],
  },
  {
    id: 'organize',
    title: 'Organize a Messy Downloads Folder',
    icon: '🧹',
    difficulty: 'Beginner',
    xp: 90,
    brief: 'Tidy files into proper subfolders using mkdir and mv.',
    seed: { downloads: { 'photo.jpg': '', 'report.pdf': '', 'song.mp3': '' } },
    start: '~/downloads',
    steps: [
      { id: 's1', instruction: 'Create an <code>images</code> folder.', hint: hint('Group image files in their own folder.', 'mkdir <folder-name>', 'mkdir images'), check: (s) => s.fs.cwd.children?.has('images') },
      { id: 's2', instruction: 'Move <code>photo.jpg</code> into <code>images</code>.', hint: hint('mv takes a source first and a destination second.', 'mv <file> <folder>/', 'mv photo.jpg images/'), check: (s) => { const i = s.fs.cwd.children?.get('images'); return i && i.children.has('photo.jpg'); } },
      { id: 's3', instruction: 'Create a <code>docs</code> folder and move <code>report.pdf</code> into it.', hint: hint('You can chain commands with && after the first command succeeds.', 'mkdir <folder> && mv <file> <folder>/', 'mkdir docs && mv report.pdf docs/'), check: (s) => { const d = s.fs.cwd.children?.get('docs'); return d && d.children.has('report.pdf'); } },
    ],
  },
  {
    id: 'recover-file',
    title: 'Recover a Missing README',
    icon: '🧰',
    difficulty: 'Beginner',
    xp: 100,
    brief: 'Find a misplaced file and copy it back into a project without touching the real computer.',
    seed: {
      projects: {
        site: { src: { 'index.js': 'console.log("site");\n' } },
        archive: { 'README.md': '# Archived Site\nRecovered from the archive.\n' },
      },
    },
    start: '~/projects/site',
    steps: [
      { id: 's1', instruction: 'Confirm the current project is missing <code>README.md</code>.', hint: hint('List the files in the current folder.', 'ls', 'ls'), check: (s) => s.history.some((h) => h.trim() === 'ls') },
      { id: 's2', instruction: 'Copy <code>README.md</code> from <code>../archive</code> into this project.', hint: hint('The archive is one folder up, then inside archive.', 'cp ../archive/<file> .', 'cp ../archive/README.md .'), check: (s) => !!s.fs.resolve('README.md') },
      { id: 's3', instruction: 'Print the recovered <code>README.md</code>.', hint: hint('Use cat to read a text file.', 'cat <file>', 'cat README.md'), check: (s) => s.history.some((h) => h.trim() === 'cat README.md') },
    ],
  },
  {
    id: 'inspect-logs',
    title: 'Inspect an App Log',
    icon: '🪵',
    difficulty: 'Intermediate',
    xp: 130,
    brief: 'Use cat, grep, pipes, and redirection to isolate an error from a log file.',
    seed: {
      projects: {
        webapp: {
          logs: {
            'app.log': '[info] server started\n[warn] slow response on /api/profile\n[error] config.json missing\n[info] retry scheduled\n',
          },
        },
      },
    },
    start: '~/projects/webapp',
    steps: [
      { id: 's1', instruction: 'Read <code>logs/app.log</code>.', hint: hint('Log files are just text files.', 'cat <path-to-log>', 'cat logs/app.log'), check: (s) => s.history.some((h) => h.trim() === 'cat logs/app.log') },
      { id: 's2', instruction: 'Filter the log for lines containing <code>error</code>.', hint: hint('grep searches text. It can read from a file or from a pipe.', 'grep error <file>', 'grep error logs/app.log'), check: (s) => s.history.some((h) => h.includes('grep error')) },
      { id: 's3', instruction: 'Save the error line to <code>error-summary.txt</code>.', hint: hint('Redirection writes command output to a file.', 'grep error <file> > <new-file>', 'grep error logs/app.log > error-summary.txt'), check: (s) => { const f = s.fs.resolve('error-summary.txt'); return f && f.content.includes('error'); } },
    ],
  },
  {
    id: 'navigate-project',
    title: 'Navigate a Real Project Tree',
    icon: '🗂️',
    difficulty: 'Beginner',
    xp: 100,
    brief: 'Move through src, hidden files, and project folders with confidence.',
    start: '~/projects/webapp',
    steps: [
      { id: 's1', instruction: 'Show hidden files in the project root.', hint: hint('Hidden files start with a dot and need the all flag.', 'ls -a', 'ls -a'), check: (s) => s.history.some((h) => h.trim() === 'ls -a') },
      { id: 's2', instruction: 'Move into <code>src/components</code>.', hint: hint('You can cd through a nested path in one command.', 'cd <folder>/<folder>', 'cd src/components'), check: (s) => s.fs.cwd.path.endsWith('/projects/webapp/src/components') },
      { id: 's3', instruction: 'Return to the project root with one command.', hint: hint('Two dots means parent folder. Repeat it for each level up.', 'cd ../..', 'cd ../..'), check: (s) => s.fs.cwd.path.endsWith('/projects/webapp') },
    ],
  },
  {
    id: 'permissions-fix',
    title: 'Fix a Script Permission',
    icon: '🔐',
    difficulty: 'Intermediate',
    xp: 140,
    brief: 'Inspect file modes and make a deployment script executable.',
    start: '~/projects/webapp',
    steps: [
      { id: 's1', instruction: 'Inspect files with long listing mode.', hint: hint('Long listing shows permission bits.', 'ls -l <folder>', 'ls -l scripts'), check: (s) => s.history.some((h) => h.trim() === 'ls -l scripts') },
      { id: 's2', instruction: 'Make <code>scripts/deploy.sh</code> executable for the owner.', hint: hint('chmod changes file modes. 755 means read/write/execute for you, read/execute for others.', 'chmod <mode> <file>', 'chmod 755 scripts/deploy.sh'), check: (s) => s.fs.resolve('scripts/deploy.sh')?.mode === '755' },
      { id: 's3', instruction: 'Confirm the permission changed.', hint: hint('Run the same inspection command again.', 'ls -l <folder>', 'ls -l scripts'), check: (s) => s.history.filter((h) => h.trim() === 'ls -l scripts').length >= 2 },
    ],
  },
  {
    id: 'git-flow',
    title: 'Make Your First Commit',
    icon: '🌿',
    difficulty: 'Intermediate',
    xp: 150,
    brief: 'Initialize a repo, stage a file, and create a commit in the safe simulator.',
    steps: [
      { id: 's1', instruction: 'Create a folder <code>my-repo</code> and enter it.', hint: hint('Create the folder, then cd into it. && can chain the two commands.', 'mkdir <folder> && cd <folder>', 'mkdir my-repo && cd my-repo'), check: (s) => s.fs.cwd.name === 'my-repo' },
      { id: 's2', instruction: 'Initialize Git in this folder.', hint: hint('A repository starts with git init.', 'git init', 'git init'), check: (s) => !!s.fs.cwd.children?.get('.git') },
      { id: 's3', instruction: 'Create a <code>README.md</code> file and write a heading into it.', hint: hint('Use echo with > to write text into a file.', 'echo "# My Repo" > README.md', 'echo "# My Repo" > README.md'), check: (s) => { const f = s.fs.cwd.children?.get('README.md'); return f && f.content.includes('# My Repo'); } },
      { id: 's4', instruction: 'Stage <code>README.md</code>.', hint: hint('git add tells Git which file should be in the next commit.', 'git add <file>', 'git add README.md'), check: (s) => s.fs.cwd.meta.git?.staged?.includes('README.md') },
      { id: 's5', instruction: 'Commit the staged file with a message.', hint: hint('Use -m and wrap the message in quotes.', 'git commit -m "message"', 'git commit -m "Add README"'), check: (s) => (s.fs.cwd.meta.git?.commits || []).length > 0 },
    ],
  },
];

function findDir(s, name) {
  const node = s.fs.cwd.children?.get(name);
  return node && node.type === 'dir' ? node : null;
}

export function getMission(id) {
  return missions.find((m) => m.id === id);
}
