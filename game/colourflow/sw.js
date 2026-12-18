const CACHE = "st-games-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/st-games-icon.svg",
  "./assets/st-games-logo.svg",
  "./assets/st-games-icon-192.png",
  "./assets/st-games-icon-512.png"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
