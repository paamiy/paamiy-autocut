// Versi terbaru diambil dulu dari internet. Kalau sedang offline, pakai salinan yang tersimpan.
const CACHE = "autocut-paamiy";
const FILES = ["./", "manifest.json", "icon-192.png", "icon-512.png"];

// Header ini membuat pengenal suara boleh memakai semua inti prosesor.
function isolate(response) {
  if (!response || response.type === "opaque" || response.status === 0) return response;
  const headers = new Headers(response.headers);
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "credentialless");
  headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  // File pengenal suara besar dan jarang berubah, jadi salinan tersimpan dipakai lebih dulu.
  if (request.url.includes("/asr/")) {
    event.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(request);
      if (hit) return isolate(hit);
      const response = await fetch(request);
      if (response.ok) event.waitUntil(cache.put(request, response.clone()));
      return isolate(response);
    }));
    return;
  }
  event.respondWith(
    fetch(request.mode === "navigate" ? new Request(request.url, { cache: "no-cache" }) : request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
        }
        return isolate(response);
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit || caches.match("./")).then(isolate))
  );
});
