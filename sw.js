/* ============================================================
   I'PORT — Service Worker (PWA)
   Кеширует статику. Данные API всегда берутся из сети.
   ============================================================ */

const CACHE = "iport-v2";
const STATIC = [
  "/", "/catalog", "/sell", "/tradein", "/pick", "/seller",
  "/i-port-site/assets/css/app.css", "/i-port-site/assets/css/admin.css",
  "/i-port-site/assets/js/core.js", "/i-port-site/assets/js/cards.js", "/i-port-site/assets/js/home.js",
  "/i-port-site/assets/js/catalog.js", "/i-port-site/assets/js/product.js", "/i-port-site/assets/js/sell.js",
  "/i-port-site/assets/js/tradein.js", "/i-port-site/assets/js/pick.js", "/i-port-site/assets/js/seller.js",
  "/i-port-site/assets/js/admin.js",
  "/i-port-site/assets/img/favicon.svg", "/i-port-site/manifest.webmanifest"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(STATIC).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/uploads/")) return;

  // Страницы: сеть, при отказе — кеш
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request).then((r) => r || caches.match("/")))
    );
    return;
  }

  // Статика: кеш, затем сеть
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fetchAndCache = fetch(e.request).then((r) => {
        if (r && r.status === 200) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return r;
      }).catch(() => cached);
      return cached || fetchAndCache;
    })
  );
});
