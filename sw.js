const CACHE_NAME = "mahdawi-library-offline-v1";
const CORE_FILES = [
  "./",
  "./index.html",
  "./reader.html",
  "./manifest.json",
  "./icon.svg",
  "./data/books.json",
  "./data/categories.json",
  "./assets/css/base.css",
  "./assets/css/components.css",
  "./assets/css/reader.css",
  "./assets/js/config.js",
  "./assets/js/arabic.js",
  "./assets/js/search.js",
  "./assets/js/library.js",
  "./assets/js/highlight.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const networkRequest = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || networkRequest;
    })
  );
});
