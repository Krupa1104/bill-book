/* Bill Book service worker: keeps a copy of the app's own files on the phone,
   so the app opens and works with no network (flight mode).
   Bills and settings are NOT stored here: they stay in the page's own storage.
   When the app files change, raise VERSION so phones fetch the new copy. */
const VERSION = "billbook-v1";
const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

// first visit: save all app files
self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// new version: delete old copies
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// every request for the app's files: answer from the saved copy first, the network only if missing
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).catch(() =>
        // offline and not saved: for page loads, show the app itself
        req.mode === "navigate" ? caches.match("./index.html") : Response.error()
      );
    })
  );
});
