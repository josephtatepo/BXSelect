// Minimal service worker: its presence (plus the web manifest) makes BXSelect
// installable as a PWA. It intentionally does NOT cache responses — a stale
// cache for an auth-driven app causes more harm than offline support is worth —
// so every request goes straight to the network.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Purge any caches left behind by a previous service worker version so a
  // returning user (including an installed PWA) can never be stuck on a stale
  // bundle — e.g. an older build that predates the light/dark theme toggle.
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
