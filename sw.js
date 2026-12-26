const CACHE_NAME = "mahdawi-library-v2";
const DATA_CACHE = "mahdawi-library-data-v2";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./reader.html",
  "./manifest.json",
  "./assets/css/base.css",
  "./assets/css/components.css",
  "./assets/js/config.js",
  "./assets/js/arabic.js",
  "./assets/js/search.js",
  "./assets/js/library.js"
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
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

function isCatalogRequest(url) {
  return url.pathname.endsWith("/data/books.json") || url.pathname.endsWith("data/books.json");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // 1) Network First لفهرس الكتب data/books.json
  if (isCatalogRequest(url)) {
    event.respondWith(
      fetch(new Request(req.url, { cache: "no-store" }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((cached) => cached || caches.match("./data/books.json"))
        )
    );
    return;
  }

  // 2) بقية الملفات: Cache First مع تحديث خلفي
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok && url.origin === self.location.origin) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
