/**
 * Migração do PWA antigo (Nuxt 2 + @nuxtjs/pwa) para o novo.
 *
 * A versão antiga não tem o botão "Atualizar", então o novo service worker
 * ficaria esperando para sempre enquanto o app antigo estivesse aberto.
 * Quando detectamos caches da versão antiga, o novo service worker assume
 * imediatamente, apaga esses caches e recarrega as janelas abertas.
 * Nas atualizações seguintes vale o fluxo normal com o botão "Atualizar".
 */
const CURRENT_CACHES = /^(workbox-precache|bible-data)/

const findLegacyCaches = async () => (await caches.keys()).filter(key => !CURRENT_CACHES.test(key))

self.addEventListener('install', event => {
  event.waitUntil(
    findLegacyCaches().then(legacy => {
      if (legacy.length) return self.skipWaiting()
    })
  )
})

self.addEventListener('activate', event => {
  const migration = (async () => {
    const legacy = await findLegacyCaches()
    if (!legacy.length) return false
    await Promise.all(legacy.map(key => caches.delete(key)))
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
