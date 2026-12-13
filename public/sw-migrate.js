/**
 * Migração do PWA antigo (Nuxt 2 + @nuxtjs/pwa) para o novo.
 *
 * A versão antiga não tem o botão "Atualizar", então o novo service worker
 * ficaria esperando para sempre enquanto o app antigo estivesse aberto.
 *
 * Como detectamos a versão antiga: todo service worker novo grava o cache-marca
 * MARKER ao ativar. Se, ao instalar, já existe um service worker ativo e a marca
 * não existe, quem está ativo é o antigo. Nesse caso o novo assume na hora,
 * apaga os caches antigos e recarrega as janelas abertas.
 * Nas atualizações seguintes vale o fluxo normal com o botão "Atualizar".
 */
const MARKER = 'biblia-sagrada-v4'
// Sinal persistente (o service worker pode ser encerrado entre install e activate)
const MIGRATING = 'biblia-sagrada-v4-migrating'
const CURRENT_CACHES = /^(workbox-precache|bible-data|biblia-sagrada-v4)/

const replacingLegacy = async () => Boolean(self.registration.active) && !(await caches.has(MARKER))

self.addEventListener('install', event => {
  event.waitUntil(
    replacingLegacy().then(legacy => {
      if (legacy) return caches.open(MIGRATING).then(() => self.skipWaiting())
    })
  )
})

self.addEventListener('activate', event => {
  const migration = (async () => {
    const legacy = await caches.has(MIGRATING)
    await caches.open(MARKER)
    if (!legacy) return false
    await caches.delete(MIGRATING)

    // Caches do app antigo (ex.: "workbox-runtime-…" com os arquivos do Nuxt 2)
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => !CURRENT_CACHES.test(key)).map(key => caches.delete(key)))
    await self.clients.claim()
    return true
  })()

  event.waitUntil(migration)

  // O recarregamento precisa acontecer DEPOIS da ativação: a navegação passa por
  // este service worker, que só atende requisições quando estiver ativo.
  migration.then(async migrated => {
    if (!migrated) return
    const windows = await self.clients.matchAll({ type: 'window' })
    windows.forEach(client => client.navigate(client.url).catch(() => undefined))
  })
})
