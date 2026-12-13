const CACHE_NAME = "st-school-remake-v4";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./portal.html",
  "./teacher.html",
  "./student.html",
  "./parent.html",
  "./css/style.css?v=4",
  "./css/templates.css?v=4",
  "./css/demo-showcase.css?v=4",
  "./manifest.json",
  "./data/school-config.json",
  "./logos/st-school-logo.png",
  "./logos/st-school-banner.jpg",
  "./logos/st-school-banner-dark.jpg",
  "./js/demo-engine.js",
  "./js/demo-video.js",
  "./js/template-gallery.js",
  "./js/security.js",
  "./js/pwa.js",
  "./js/drawer.js",
  "./js/cloud.js",
  "./js/auth.js",
  "./js/index.js",
  "./js/marks-engine.js",
  "./js/attendance-engine.js",
  "./js/timetable-engine.js",
  "./js/idcard-engine.js",
  "./js/teacher.js",
  "./js/student.js",
  "./js/parent.js"
];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.allSettled(STATIC_ASSETS.map(a => c.add(a)))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});
