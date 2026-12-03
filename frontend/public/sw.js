const CACHE = "getlost-v2";
const OUTDOOR_IMAGES = ["alpine-lake", "hiking", "climbing", "mountain_biking"]
  .map((name) => "/outdoors/" + name + ".webp");

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await fetch("/index.html", { cache: "reload" });
    if (!shell.ok) throw new Error("App shell unavailable");
    const html = await shell.clone().text();
    const entryAssets = Array.from(
      html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
      (match) => match[1],
    );
    const cache = await caches.open(CACHE);
    await cache.addAll([...new Set([...entryAssets, ...OUTDOOR_IMAGES])]);
    await cache.put("/index.html", shell);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("getlost-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match("/index.html", { cacheName: CACHE })) ?? Response.error()),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/") || OUTDOOR_IMAGES.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        try {
          await cache.put(request, response.clone());
        } catch {
          // Serve the asset even if storage is full.
        }
      }
      return response;
    })());
  }
});
