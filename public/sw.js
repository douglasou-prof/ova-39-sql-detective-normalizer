/* OVA 39 — service worker com cache primeiro para funcionar offline depois da primeira visita. */
const VERSAO = 'ova39-v2'
const ESSENCIAIS = ['/', '/index.html', '/sql-wasm.wasm', '/manifest.webmanifest', '/favicon.svg', '/og.png']

// Os nomes dos arquivos do build têm hash, então lemos o index.html e
// guardamos também o JS e o CSS que ele referencia. Sem isso, a página
// abriria offline mas ficaria em branco.
async function guardarBuild() {
  try {
    const resposta = await fetch('/index.html', { cache: 'no-store' })
    if (!resposta.ok) return
    const html = await resposta.clone().text()
    const cache = await caches.open(VERSAO)
    await cache.put('/index.html', resposta)
    const arquivos = [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]))]
    await Promise.all(
      arquivos.map((url) =>
        fetch(url)
          .then((r) => (r.ok ? cache.put(url, r) : undefined))
          .catch(() => undefined),
      ),
    )
  } catch {
    // Sem rede no primeiro acesso: o cache fica só com os essenciais.
  }
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(VERSAO)
      .then((cache) => cache.addAll(ESSENCIAIS))
      .then(() => guardarBuild())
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

  // A página em si vem sempre da rede (para pegar o build novo) e só cai no
  // cache quando não há internet. Os arquivos com hash no nome são imutáveis.
  if (requisicao.mode === 'navigate') {
    evento.respondWith(
      fetch(requisicao)
        .then((resposta) => {
          const copia = resposta.clone()
          caches.open(VERSAO).then((cache) => cache.put('/index.html', copia))
          return resposta
        })
        .catch(() => caches.match('/index.html', { ignoreVary: true })),
    )
    return
  }

  evento.respondWith(
    caches.match(requisicao, { ignoreVary: true, ignoreSearch: true }).then((emCache) => {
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
