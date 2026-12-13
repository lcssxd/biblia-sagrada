import { useBibleStore } from '~/stores/bible'

/**
 * Lembrete diário do versículo do dia, sem servidor.
 *
 * Usa a "sincronização periódica em segundo plano" do navegador: de tempos em
 * tempos o service worker acorda (public/sw-reminder.js) e, se já passou do
 * horário escolhido e o versículo de hoje ainda não foi lido, mostra a
 * notificação. Quem decide quando acordar é o aparelho, então o aviso chega
 * a partir do horário, não no minuto exato.
 *
 * Disponível no Chrome/Edge do Android com o app instalado. No iPhone e nos
 * outros navegadores, um app web só recebe notificações vindas de um servidor.
 */
const STATE_CACHE = 'biblia-sagrada-v4-state'
const STATE_URL = '/__reminder.json'
const SYNC_TAG = 'daily-verse'
const UPCOMING_DAYS = 30

const canNotify = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
const canSync = () =>
  canNotify() && typeof ServiceWorkerRegistration !== 'undefined' && 'periodicSync' in ServiceWorkerRegistration.prototype

const getRegistration = async () => {
  if (!('serviceWorker' in navigator)) return null
  return (await navigator.serviceWorker.getRegistration()) || null
}

export function useReminder() {
  const store = useBibleStore()
  const { referenceName } = useBooks()

  /** Referências dos próximos dias, para o texto da notificação */
  const upcoming = () => {
    const result = {}
    for (let index = 0; index < UPCOMING_DAYS; index++) {
      const date = new Date()
      date.setDate(date.getDate() + index)
      const ref = dailyVerseRef(date)
      const verse = ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse
      result[dayKey(date)] = referenceName(ref.book_number, ref.chapter, verse)
    }
    return result
  }

  /** Grava o que o service worker precisa saber (ele não lê o localStorage) */
  const syncState = async () => {
    if (!('caches' in window)) return
    const cache = await caches.open(STATE_CACHE)
    const previous = await cache.match(STATE_URL).then(r => r?.json()).catch(() => null)
    const state = {
      enabled: store.reminderEnabled,
      time: store.reminderTime,
      silent: store.reminderSilent,
      lastRead: store.readingDays.at(-1) || null,
      lastNotified: previous?.lastNotified || null,
      streak: store.streak,
      upcoming: upcoming()
    }
    await cache.put(STATE_URL, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }))
  }

  /**
   * Liga o lembrete. Resultado: 'ok', 'denied' (notificações bloqueadas),
   * 'install' (precisa instalar o app) ou 'unsupported'.
   */
  const enable = async () => {
    if (!canSync()) return 'unsupported'
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return 'denied'
    const registration = await getRegistration()
    if (!registration?.periodicSync) return 'install'
    const status = await navigator.permissions?.query({ name: 'periodic-background-sync' }).catch(() => null)
    if (status && status.state !== 'granted') return 'install'
    try {
      // O navegador aplica o próprio intervalo mínimo; pedimos o menor possível
      await registration.periodicSync.register(SYNC_TAG, { minInterval: 60 * 60 * 1000 })
    } catch {
      return 'install'
    }
    store.setReminderEnabled(true)
    await syncState()
    return 'ok'
  }

  const disable = async () => {
    store.setReminderEnabled(false)
    const registration = await getRegistration()
    await registration?.periodicSync?.unregister(SYNC_TAG).catch(() => undefined)
    await syncState()
  }

  /** Mostra agora uma notificação igual à do lembrete */
  const test = async () => {
    if (!canNotify()) return false
    const permission = await Notification.requestPermission()
    const registration = await getRegistration()
    if (permission !== 'granted' || !registration) return false
    const reference = upcoming()[dayKey()]
    await registration.showNotification('Versículo do dia', {
      body: `${reference} · Toque para ler`,
      icon: '/favicon.ico',
      tag: SYNC_TAG,
      silent: store.reminderSilent,
      data: { url: '/' }
    })
    return true
  }

  return { supported: canSync(), notifySupported: canNotify(), syncState, enable, disable, test }
}
