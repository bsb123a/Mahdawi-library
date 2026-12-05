const CACHE_NAME = "mahdawi-library-v2";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./reader.html",
  "./manifest.json",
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
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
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
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
