/* ST GAMES + MONETAG + ST REWARDS SERVICE WORKER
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

const GAME_CACHE = "stgames-apk-cache-v4";
const SW_CACHE = "stgames-root-shell-v4";
const ASSET_CACHE = "stgames-fast-assets-v1";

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
   INSTALL
============================== */

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(SW_CACHE)
            .then(cache => Promise.allSettled(APP_SHELL.map(url => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

/* ==============================
   ACTIVATE (Keep GAME_CACHE intact)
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
   FETCH - INSTANT CACHE-FIRST + OFFLINE GAME SUPPORT
============================== */

self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Only handle requests from this website.
    if (url.origin !== self.location.origin) return;

    // Bypass Service Worker completely for Admin Studio, Cloudflare postback routes, and sw.js itself.
    // Returning without event.respondWith() prevents ERR_FAILED and always loads fresh from network.
    if (
        url.pathname === "/admin.html" ||
        url.pathname === "/sw.js" ||
        url.pathname.startsWith("/bitcotasks-postback") ||
        url.pathname.startsWith("/cpx-postback")
    ) {
        return;
    }

    // Network-first for ST Rewards Hub HTML so updates (BitcoTasks / CPX / timers) appear immediately.
    if (url.pathname === "/reward" || url.pathname === "/reward/" || url.pathname === "/reward/index.html") {
        event.respondWith((async () => {
            const shellCache = await caches.open(SW_CACHE);
            try {
                const netResp = await fetch(request);
                if (netResp && netResp.status === 200) {
                    shellCache.put("/reward/index.html", netResp.clone());
                }
                return netResp;
            } catch (err) {
                const cached = await shellCache.match("/reward/index.html")
                    || await shellCache.match(request, { ignoreSearch: true });
                return cached || new Response("You are offline.", { status: 503 });
            }
        })());
        return;
    }

    // Cache-first for games.json (instant 0ms load after first visit, silent background refresh).
    if (url.pathname === "/games.json") {
        event.respondWith((async () => {
            const cache = await caches.open(ASSET_CACHE);
            const cached = await cache.match(request, { ignoreSearch: true });
            const networkFetch = fetch(request).then(resp => {
                if (resp && resp.status === 200) {
                    cache.put("/games.json", resp.clone());
                }
                return resp;
            }).catch(() => cached);
            return cached || networkFetch;
        })());
        return;
    }

    // Cache-first for all static assets (game logos, reward banners, ST Coins, MP3/MP4, CSS, JS, fonts)
    if (/\.(png|jpe?g|webp|svg|gif|ico|mp3|wav|mp4|css|js|woff2?)$/i.test(url.pathname)) {
        event.respondWith((async () => {
            const gameCache = await caches.open(GAME_CACHE);
            const fromGame = await gameCache.match(request, { ignoreSearch: true });
            if (fromGame) return fromGame;

            const assetCache = await caches.open(ASSET_CACHE);
            const fromAsset = await assetCache.match(request, { ignoreSearch: true });
            if (fromAsset) return fromAsset;

            const shellCache = await caches.open(SW_CACHE);
            const fromShell = await shellCache.match(request, { ignoreSearch: true });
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

    // HTML & offline game navigation
    event.respondWith((async () => {
        try {
            // First: check downloaded game cache.
            const gameCache = await caches.open(GAME_CACHE);
            let cachedResponse = await gameCache.match(request)
                || await gameCache.match(request, { ignoreSearch: true });
            if (cachedResponse) {
                return cachedResponse;
            }

            // Second: check ST GAMES app shell (instant open, background refresh).
            const shellCache = await caches.open(SW_CACHE);
            cachedResponse = await shellCache.match(request, { ignoreSearch: true });
            if (cachedResponse) {
                fetch(request).then(resp => {
                    if (resp && resp.status === 200) {
                        shellCache.put(request, resp.clone());
                    }
                }).catch(() => {});
                return cachedResponse;
            }

            // Third: fetch from internet & cache for next visit.
            const netResp = await fetch(request);
            if (netResp && netResp.status === 200 && request.mode === "navigate") {
                shellCache.put(request, netResp.clone());
            }
            return netResp;

        } catch (error) {
            // Offline fallback for app navigation.
            if (request.mode === "navigate") {
                const shellCache = await caches.open(SW_CACHE);
                const fallbackKey = url.pathname.startsWith("/stgames-apk")
                    ? "/stgames-apk/index.html"
                    : url.pathname.startsWith("/reward")
                        ? "/reward/index.html"
                        : "/index.html";
                const offlinePage = await shellCache.match(fallbackKey)
                    || await shellCache.match("/stgames-apk/index.html");
                if (offlinePage) {
                    return offlinePage;
                }
            }

            return new Response(
                "You are offline. This game or page is not downloaded yet.",
                {
                    status: 503,
                    headers: {
                        "Content-Type": "text/plain; charset=utf-8"
                    }
                }
            );
        }
    })());
});
