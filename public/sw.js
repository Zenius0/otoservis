// UstaTakip çevrimdışı desteği: uygulama ekranları ve dosyaları telefonda saklanır.
// Müşteri verisi burada tutulmaz; yalnızca kendi alan adımızdaki uygulama dosyaları.
const CACHE = "ustatakip-v1";
const PAGES = ["/", "/gecmis", "/hatirlatmalar", "/veresiye", "/ayarlar", "/kvkk"];
const FILES = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const assets = new Set(FILES);
      for (const page of PAGES) {
        const response = await fetch(page);
        if (!response.ok) throw new Error(page);
        const html = await response.clone().text();
        for (const [url] of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(url);
        await cache.put(page, response);
      }
      await Promise.all([...assets].map((url) => cache.add(url).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const isStatic = url.pathname.startsWith("/_next/static/");
  const isPage = request.mode === "navigate";
  if (!isStatic && !isPage && !FILES.includes(url.pathname)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const key = isPage ? url.pathname : request;
      // Dosya adları içeriğe göre değiştiği için statik dosyalar doğrudan önbellekten gelir.
      if (isStatic) {
        const hit = await cache.match(key, { ignoreVary: true });
        if (hit) return hit;
      }
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(key, response.clone());
        return response;
      } catch (error) {
        const hit = (await cache.match(key, { ignoreVary: true })) || (isPage && (await cache.match("/")));
        if (hit) return hit;
        throw error;
      }
    })(),
  );
});
