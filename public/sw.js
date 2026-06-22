const CACHE = "mavi-fit-v1";

// arquivos que ficam disponíveis mesmo sem internet
const PRECACHE = [
  "/",
  "/index.html",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png"
];

// ── Instalação: pré-carrega os arquivos essenciais ──────────────────────────
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(PRECACHE))
  );
  self.skipWaiting();
});

// ── Ativação: limpa caches antigos ──────────────────────────────────────────
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch: network first, cache como fallback ───────────────────────────────
self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);

  // chamadas para a API sempre vão direto para a rede (nunca do cache)
  if (url.pathname.startsWith("/api") || url.hostname.includes("railway.app")) {
    event.respondWith(fetch(request));
    return;
  }

  // fotos do Cloudinary: cache por 7 dias
  if (url.hostname.includes("cloudinary.com")) {
    event.respondWith(
      caches.open(CACHE).then(async cache => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // tudo mais: tenta rede, cai no cache se offline
  event.respondWith(
    fetch(request)
      .then(response => {
        const clone = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, clone));
        return response;
      })
      .catch(() => caches.match(request))
  );
});
