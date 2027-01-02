const CACHE_NAME = "cbn-manager-shell-v1";
const APP_SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("cbn-manager-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Never intercept API traffic, credentials, POSTs, or cross-origin requests.
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("authorization")) return;

  const isAppShell = request.mode === "navigate" || ["/manifest.webmanifest", "/icon.svg"].includes(url.pathname);
  if (!isAppShell) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      const cached = await cache.match(request) || await cache.match("/index.html");
      return cached || new Response("CBN Manager يحتاج إلى اتصال بالإنترنت لتسجيل الدخول ومزامنة بيانات النادي.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
