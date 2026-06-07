// Minimal service worker: its presence (plus the web manifest) makes BXSelect
// installable as a PWA. It intentionally does NOT cache responses — a stale
// cache for an auth-driven app causes more harm than offline support is worth —
// so every request goes straight to the network.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
