const CACHE_NAME = 'space-shooter-3d-hd-v5';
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
  './assets/emerald_wing.png',
  './assets/flame_cruiser.png',
  './assets/seraphim.png',
  './assets/azure.png',
  './assets/cryo.png',
  './assets/drone.png',
  './assets/plasma_green.png',
  './assets/laser_bar_green.png',
  './assets/rocket_flame.png',
  './assets/laser_gold.png',
  './assets/bolt_cyan.png',
  './assets/shard_cryo.png',
  './assets/orb_enemy.png',
  './assets/explosion_glow.png',
  './assets/enemy_wasp.png',
  './assets/enemy_beetle.png',
  './assets/enemy_cyberfly.png',
  './assets/enemy_swooper.png',
  './assets/boss_overlord.png',
  './assets/boss_cryo.png',
  './assets/boss_inferno.png',
  './assets/asteroid.png',
  './assets/planet_earth.png',
  './assets/planet_mars.png',
  './assets/planet_mercury.png',
  './assets/planet_venus.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
