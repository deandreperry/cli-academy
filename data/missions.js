// missions.js — guided real-world challenges. Each step validates against the
// live shell state via a check(shell) predicate, with a hint if the learner
// gets stuck.

export const missions = [
  {
    id: 'portfolio',
    title: 'Build a Portfolio Project',
    icon: '🎨',
    difficulty: 'Beginner',
    xp: 80,
    brief: 'Scaffold the folder and files for a simple personal website.',
    steps: [
      { id: 's1', instruction: 'Create a folder called <code>portfolio</code>.', hint: 'Use mkdir portfolio (or md on Windows).', check: (s) => !!findDir(s, 'portfolio') },
      { id: 's2', instruction: 'Move into the <code>portfolio</code> folder.', hint: 'cd portfolio', check: (s) => s.fs.cwd.name === 'portfolio' },
      { id: 's3', instruction: 'Create <code>index.html</code>.', hint: 'touch index.html', check: (s) => s.fs.cwd.children?.has('index.html') },
      { id: 's4', instruction: 'Create <code>styles.css</code>.', hint: 'touch styles.css', check: (s) => s.fs.cwd.children?.has('styles.css') },
      { id: 's5', instruction: 'Create <code>app.js</code>.', hint: 'touch app.js', check: (s) => s.fs.cwd.children?.has('app.js') },
    ],
  },
  {
    id: 'organize',
    title: 'Organise a Messy Downloads Folder',
    icon: '🧹',
    difficulty: 'Beginner',
    xp: 90,
    brief: 'Tidy files into proper subfolders using mkdir and mv.',
    seed: { downloads: { 'photo.jpg': '', 'report.pdf': '', 'song.mp3': '' } },
    start: '~/downloads',
    steps: [
      { id: 's1', instruction: 'Create an <code>images</code> folder.', hint: 'mkdir images', check: (s) => s.fs.cwd.children?.has('images') },
      { id: 's2', instruction: 'Move <code>photo.jpg</code> into <code>images</code>.', hint: 'mv photo.jpg images/', check: (s) => { const i = s.fs.cwd.children?.get('images'); return i && i.children.has('photo.jpg'); } },
      { id: 's3', instruction: 'Create a <code>docs</code> folder and move <code>report.pdf</code> into it.', hint: 'mkdir docs && mv report.pdf docs/', check: (s) => { const d = s.fs.cwd.children?.get('docs'); return d && d.children.has('report.pdf'); } },
    ],
  },
  {
    id: 'git-flow',
    title: 'Make Your First Commit',
    icon: '🌿',
    difficulty: 'Intermediate',
    xp: 120,
    brief: 'Initialise a repo, create a file, and commit it. (Use the Git Academy simulator for full Git practice.)',
    steps: [
      { id: 's1', instruction: 'Create a folder <code>my-repo</code> and enter it.', hint: 'mkdir my-repo && cd my-repo', check: (s) => s.fs.cwd.name === 'my-repo' },
      { id: 's2', instruction: 'Create a <code>README.md</code> file.', hint: 'touch README.md', check: (s) => s.fs.cwd.children?.has('README.md') },
      { id: 's3', instruction: 'Write a heading into it: <code>echo "# My Repo" > README.md</code>.', hint: 'echo "# My Repo" > README.md', check: (s) => { const f = s.fs.cwd.children?.get('README.md'); return f && f.content.includes('#'); } },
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
