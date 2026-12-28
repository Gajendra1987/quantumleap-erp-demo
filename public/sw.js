// QuantumLeap Offline Shell Service Worker (Sprint 14 / QLV2-83)
// DPDP Act 2023 Security Rule: NEVER cache /api/* responses, JWTs, or student PII in Cache Storage!
const SHELL_CACHE = 'ql-shell-v1'
const SHELL_ASSETS = ['./', './index.html', './manifest.webmanifest', './favicon.svg']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Strict bypass for API / auth / dynamic traffic — never cache sensitive school data
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res && res.ok && (request.destination === 'style' || request.destination === 'script' || request.destination === 'image')) {
            const copy = res.clone()
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => {})
          }
          return res
        })
        .catch(() => cached || caches.match('./index.html'))
      return cached || network
    }),
  )
})
