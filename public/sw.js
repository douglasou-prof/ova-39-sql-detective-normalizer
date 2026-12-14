/* OVA 39 — service worker com cache primeiro para funcionar offline depois da primeira visita. */
const VERSAO = 'ova39-v1'
const ESSENCIAIS = ['/', '/index.html', '/sql-wasm.wasm', '/manifest.webmanifest', '/favicon.svg', '/og.png']

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(VERSAO)
      .then((cache) => cache.addAll(ESSENCIAIS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== VERSAO).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (evento) => {
  const requisicao = evento.request
  if (requisicao.method !== 'GET') return

  const url = new URL(requisicao.url)
  if (url.origin !== self.location.origin) return

  evento.respondWith(
    caches.match(requisicao).then((emCache) => {
      if (emCache) {
        // Atualiza o cache em segundo plano para a próxima visita.
        fetch(requisicao)
          .then((resposta) => {
            if (resposta.ok) caches.open(VERSAO).then((cache) => cache.put(requisicao, resposta))
          })
          .catch(() => {})
        return emCache
      }

      return fetch(requisicao)
        .then((resposta) => {
          if (resposta.ok && resposta.type === 'basic') {
            const copia = resposta.clone()
            caches.open(VERSAO).then((cache) => cache.put(requisicao, copia))
          }
          return resposta
        })
        .catch(() => {
          if (requisicao.mode === 'navigate') return caches.match('/index.html')
          return new Response('Recurso indisponível offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
        })
    }),
  )
})
