// STGames Hybrid Service Worker (Cache-First App Shell + Runtime Real Photo Cache)
const SHELL_CACHE = 'stgames-slide50-shell-v3';
const PHOTO_CACHE = 'stgames-slide50-photos-v3';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './images-heroes.js',
  './images-nature.js',
  './game.js',
  './stgames-logo.svg',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== SHELL_CACHE && k !== PHOTO_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = event.request.url;
  // Cache real HD photos when loaded online so they work offline too
  if (url.includes('wikimedia.org') || url.includes('unsplash.com')) {
    event.respondWith(
      caches.open(PHOTO_CACHE).then(cache =>
        cache.match(event.request).then(cached => {
          if (cached) return cached;
          return fetch(event.request).then(resp => {
            if (resp && (resp.ok || resp.type === 'opaque')) {
              cache.put(event.request, resp.clone());
            }
            return resp;
          });
        })
      )
    );
    return;
  }

  // App shell cache-first
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request))
  );
});
