const CACHE_NAME = 'space-shooter-pro-v6';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './js/ads.js',
  './js/audio.js',
  './js/themes.js',
  './js/ships.js',
  './js/enemies.js',
  './js/levels.js',
  './js/game.js',
  './assets/asteroid.png',
  './assets/azure.png',
  './assets/bolt_cyan.png',
  './assets/boss_cryo.png',
  './assets/boss_inferno.png',
  './assets/boss_overlord.png',
  './assets/cobra.png',
  './assets/cryo_pulse.png',
  './assets/cryo_teardrop.png',
  './assets/drone.png',
  './assets/emerald_wing.png',
  './assets/enemy_beetle.png',
  './assets/enemy_bomb_orb.png',
  './assets/enemy_cyberfly.png',
  './assets/enemy_missile.png',
  './assets/enemy_orb.png',
  './assets/enemy_plasma_needle.png',
  './assets/enemy_swooper.png',
  './assets/enemy_turret.png',
  './assets/enemy_wasp.png',
  './assets/explosion_glow.png',
  './assets/flame_cruiser.png',
  './assets/homing_violet.png',
  './assets/laser_bar_green.png',
  './assets/laser_gold.png',
  './assets/nova_phantom.png',
  './assets/pickup_shield.png',
  './assets/pickup_upgrade.png',
  './assets/planet_earth.png',
  './assets/planet_mars.png',
  './assets/planet_mercury.png',
  './assets/planet_venus.png',
  './assets/plasma_green.png',
  './assets/rocket_flame.png',
  './assets/seraphim.png',
  './assets/thunderbolt.png'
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
  if (!e.request.url.startsWith(self.location.origin)) return; // Never cache third-party Monetag scripts!
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});
