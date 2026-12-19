/**
 * Lembrete diário do versículo do dia (veja app/composables/useReminder.js).
 * O app grava o estado em um cache; aqui ele é lido quando o navegador
 * acorda o service worker pela sincronização periódica.
 */
const REMINDER_CACHE = 'biblia-sagrada-v4-state'
const REMINDER_URL = '/__reminder.json'
const REMINDER_TAG = 'daily-verse'

/** Data deslocada para Brasília (UTC-3): ler sempre com os métodos UTC */
const toBrasilia = date => new Date(date.getTime() - 3 * 60 * 60 * 1000)

const readReminder = async () => {
  const cache = await caches.open(REMINDER_CACHE)
  const response = await cache.match(REMINDER_URL)
  return response ? response.json() : null
}

const writeReminder = async state => {
  const cache = await caches.open(REMINDER_CACHE)
  await cache.put(REMINDER_URL, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }))
}

/** Avisa uma vez por dia, depois do horário escolhido, se ainda não leu */
const remindIfNeeded = async (now = new Date()) => {
  const state = await readReminder()
  if (!state?.enabled) return
  const local = toBrasilia(now)
  const today = local.toISOString().slice(0, 10)
  if (state.lastRead === today || state.lastNotified === today) return
  const [hours, minutes] = String(state.time || '08:00').split(':').map(Number)
  if (local.getUTCHours() * 60 + local.getUTCMinutes() < hours * 60 + minutes) return

  const reference = state.upcoming?.[today]
  const streak = Number(state.streak) || 0
  const body = [
    reference ? `${reference} · Toque para ler` : 'Toque para ler o versículo de hoje',
    streak > 1 ? `Não perca sua sequência de ${streak} dias` : null
  ].filter(Boolean).join('\n')

  await self.registration.showNotification('Versículo do dia', {
    body,
    icon: '/favicon.ico',
    tag: REMINDER_TAG,
    silent: Boolean(state.silent),
    data: { url: '/' }
  })
  await writeReminder({ ...state, lastNotified: today })
}

self.addEventListener('periodicsync', event => {
  if (event.tag === REMINDER_TAG) event.waitUntil(remindIfNeeded())
})

// Toque na notificação: abre o app no versículo do dia
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async windows => {
      const client = windows[0]
      if (!client) return self.clients.openWindow(url)
      await client.focus()
      return client.navigate?.(url)
    })
  )
})
