// sw.js — small app-shell cache for the build-free GitHub Pages deployment.

const CACHE_NAME = 'cli-academy-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/theme.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './js/app.js',
  './js/core/adaptive.js',
  './js/core/dom.js',
  './js/core/filesystem.js',
  './js/core/gamify.js',
  './js/core/router.js',
  './js/core/search.js',
  './js/core/shell.js',
  './js/core/store.js',
  './js/components/palette.js',
  './js/components/terminal.js',
  './js/components/ui.js',
  './js/views/battles.js',
  './js/views/certification.js',
  './js/views/dashboard.js',
  './js/views/explorer.js',
  './js/views/git.js',
  './js/views/glossary.js',
  './js/views/lesson.js',
  './js/views/missions.js',
  './js/views/module.js',
  './js/views/node.js',
  './js/views/onboarding.js',
  './js/views/progress.js',
  './js/views/quiz.js',
  './js/views/reference.js',
  './js/views/roadmap.js',
  './js/views/shortcuts.js',
  './js/views/simulator.js',
  './js/views/troubleshooting.js',
  './js/views/workflows.js',
  './data/badges.js',
  './data/certification.js',
  './data/commands.js',
  './data/errors.js',
  './data/missions.js',
  './data/modules.js',
  './data/shortcuts.js',
  './data/terminology.js',
  './data/workflows.js',
  './assets/icon.svg',
  './assets/maskable-icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => key !== CACHE_NAME)
      .map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached || caches.match('./index.html'));
      return cached || network;
    })
  );
});
