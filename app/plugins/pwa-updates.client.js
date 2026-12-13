/**
 * Procura por novas versões do app sempre que ele volta a ficar visível
 * (além da verificação periódica configurada no nuxt.config).
 * Quando houver, o componente <UpdateApp> mostra o botão "Atualizar".
 */
export default defineNuxtPlugin(nuxtApp => {
  let registration = null

  const checkForUpdates = async () => {
    if (!registration && 'serviceWorker' in navigator) {
      registration = (await navigator.serviceWorker.getRegistration()) || null
    }
    if (!registration || registration.installing || !navigator.onLine) return
    try {
      await registration.update()
    } catch (error) {
      console.warn('Não foi possível verificar atualizações:', error)
    }
  }

  nuxtApp.hook('service-worker:registered', ({ registration: r }) => {
    registration = r
  })

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdates()
  })

  return { provide: { checkForUpdates } }
})
