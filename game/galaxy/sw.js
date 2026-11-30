const CACHE_NAME = 'space-shooter-hd-v4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './js/audio.js',
  './js/themes.js',
  './js/ships.js',
  './js/enemies.js',
  './js/levels.js',
  './js/game.js',
  './assets/cobra.png',
  './assets/seraphim.png',
  './assets/azure.png',
  './assets/crimson.png',
  './assets/cryo.png',
  './assets/drone.png',
  './assets/plasma_green.png',
  './assets/laser_gold.png',
  './assets/bolt_cyan.png',
  './assets/missile_red.png',
  './assets/shard_cryo.png',
  './assets/orb_enemy.png',
  './assets/enemy_wasp.png',
  './assets/enemy_beetle.png',
  './assets/enemy_cyberfly.png',
  './assets/enemy_interceptor.png',
  './assets/boss_cryo.png',
  './assets/boss_overlord.png',
  './assets/asteroid.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
