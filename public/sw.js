// Service worker do Life Tracker — só cuida de instalabilidade (PWA) e de um
// fallback offline decente. Não faz cache de dados pessoais (API, páginas
// dinâmicas): são sempre buscados na rede, nunca servidos velhos.
const CACHE_VERSION = "lt-shell-v1"
const OFFLINE_URL = "/offline"
const PRECACHE_URLS = [OFFLINE_URL, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"]

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET") return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Navegação entre páginas: sempre tenta a rede primeiro (dados sempre
  // atuais); só cai no fallback offline se realmente não houver conexão.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)))
    return
  }

  // Assets estáticos do build (hash no nome do arquivo — nunca mudam de
  // conteúdo para a mesma URL) e ícones: cache-first, evita rebaixar toda
  // carga de página a uma ida à rede.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone()
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy))
            return res
          })
      )
    )
    return
  }

  // Todo o resto (API, páginas de dados) passa direto — nunca cacheado.
})
