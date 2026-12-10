/* OYONID Map PWA shell — keep this version aligned with index.html assets. */
const CACHE_NAME = "oyonid-shell-v14.0.51";
const SHELL = [
  "./",
  "./index.html",
  "./css/app.css?v=14.0.51",
  "./js/app.js?v=14.0.51",
  "./manifest.json",
  "./assets/oyonid-pwa.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("oyonid-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // HTML navigations: prefer the latest server copy; use the cached app shell offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy)));
          }
          return response;
        })
        .catch(() => caches.match("./index.html").then(cached => cached || Response.error()))
    );
    return;
  }

  // Only cache static same-origin assets. Do not cache arbitrary data/API responses.
  if (["script", "style", "image", "font"].includes(request.destination) ||
      url.pathname.endsWith("/manifest.json")) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(request, copy)));
          }
          return response;
        });
      })
    );
  }
});
