/* ST GAMES + MONETAG + ST REWARDS + ST WORLD 3D SERVICE WORKER
   Upload to: https://stgames.online/sw.js
*/

"use strict";

/* ==============================
   MONETAG INTEGRATION (PRESERVED)
============================== */

self.options = {
    domain: "5gvci.com",
    zoneId: 12313773
};

self.lary = "";

importScripts(
    "https://5gvci.com/act/files/service-worker.min.js?r=sw"
);

/* ==============================
   ST GAMES CACHE SETTINGS
============================== */

const GAME_CACHE = "stgames-apk-cache-v4";   // Preserved so downloaded offline games stay intact
const SW_CACHE = "stgames-root-shell-v5";    // Bumped to clear old stuck HTML/JS caches
const ASSET_CACHE = "stgames-fast-assets-v2";

const APP_SHELL = [
    "/",
    "/index.html",
    "/games.json",
    "/reward/",
    "/reward/index.html",
    "/reward/rewards_banner.png",
    "/reward/coin.png",
    "/stgames-apk/",
    "/stgames-apk/index.html",
    "/stgames-apk/manifest.json"
];

/* ==============================
   INSTALL (Activate Immediately)
============================== */

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(SW_CACHE)
            .then(cache => Promise.allSettled(APP_SHELL.map(url => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

/* ==============================
   ACTIVATE (Purge old shells, keep GAME_CACHE intact)
============================== */

self.addEventListener("activate", event => {
    const KEEP_CACHES = new Set([GAME_CACHE, SW_CACHE, ASSET_CACHE]);
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys.filter(k => !KEEP_CACHES.has(k)).map(k => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

/* ==============================
   FETCH - INSTANT UPDATES FOR CODE/DATA + FAST MEDIA CACHE
============================== */

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Only handle requests from this website (never intercept Firebase / GitHub API / FormSubmit).
    if (url.origin !== self.location.origin) return;

    // 1. Bypass Service Worker completely for ALL Admin pages (root & subfolders), postbacks, and sw.js itself.
    if (
        url.pathname === "/sw.js" ||
        url.pathname.endsWith("/admin.html") ||
        url.pathname.includes("/admin-app.js") ||
        url.pathname.startsWith("/bitcotasks-postback") ||
        url.pathname.startsWith("/cpx-postback")
    ) {
        return;
    }

    // 2. NETWORK-FIRST for HTML, JS, CSS, and JSON (loads new updates & city-plots.json / games.json instantly!)
    const isCodeOrData =
        request.mode === "navigate" ||
        /\.(html|htm|js|css|json)$/i.test(url.pathname) ||
        url.pathname.endsWith("/");

    if (isCodeOrData) {
        event.respondWith((async () => {
            const shellCache = await caches.open(SW_CACHE);
            try {
                const netResp = await fetch(request, { cache: "no-store" });
                if (netResp && netResp.status === 200) {
                    shellCache.put(request, netResp.clone());
                }
                return netResp;
            } catch (err) {
                // Offline fallback: check downloaded games cache first, then app shell cache.
                const gameCache = await caches.open(GAME_CACHE);
                const fromGame = await gameCache.match(request)
                    || await gameCache.match(request, { ignoreSearch: true });
                if (fromGame) return fromGame;

                const fromShell = await shellCache.match(request)
                    || await shellCache.match(request, { ignoreSearch: true });
                if (fromShell) return fromShell;

                if (request.mode === "navigate") {
                    const fallbackKey = url.pathname.startsWith("/stgames-apk")
                        ? "/stgames-apk/index.html"
                        : url.pathname.startsWith("/reward")
                            ? "/reward/index.html"
                            : "/index.html";
                    const offlinePage = await shellCache.match(fallbackKey)
                        || await shellCache.match("/stgames-apk/index.html");
                    if (offlinePage) return offlinePage;
                }

                return new Response(
                    "You are offline. This game or page is not downloaded yet.",
                    {
                        status: 503,
                        headers: { "Content-Type": "text/plain; charset=utf-8" }
                    }
                );
            }
        })());
        return;
    }

    // 3. CACHE-FIRST for heavy media & 3D assets (logos, banners, audio, video, fonts, .glb models)
    if (/\.(png|jpe?g|webp|svg|gif|ico|mp3|wav|mp4|woff2?|glb|gltf|bin)$/i.test(url.pathname)) {
        event.respondWith((async () => {
            const gameCache = await caches.open(GAME_CACHE);
            const fromGame = await gameCache.match(request);
            if (fromGame) return fromGame;

            const assetCache = await caches.open(ASSET_CACHE);
            const fromAsset = await assetCache.match(request);
            if (fromAsset) return fromAsset;

            const shellCache = await caches.open(SW_CACHE);
            const fromShell = await shellCache.match(request);
            if (fromShell) return fromShell;

            try {
                const netResp = await fetch(request);
                if (netResp && netResp.status === 200) {
                    assetCache.put(request, netResp.clone());
                }
                return netResp;
            } catch (err) {
                return new Response("", { status: 504 });
            }
        })());
        return;
    }
});
