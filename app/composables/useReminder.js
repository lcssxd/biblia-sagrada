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
 * No app Android, quem avisa é o próprio sistema (Reminder.java): o lembrete, com
 * as mesmas regras, e também o texto do versículo do dia, 3 vezes ao dia até ler.
 *
 * Disponível no Chrome/Edge do Android com o app instalado. No iPhone e nos
 * outros navegadores, um app web só recebe notificações vindas de um servidor.
 */
const STATE_CACHE = 'biblia-sagrada-v4-state'
const STATE_URL = '/__reminder.json'
const SYNC_TAG = 'daily-verse'
const UPCOMING_DAYS = 30
// Com o texto (o app precisa abrir ao menos uma vez nesse período para renovar)
const VERSE_TEXT_DAYS = 14

const canNotify = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
const canSync = () =>
  canNotify() && typeof ServiceWorkerRegistration !== 'undefined' && 'periodicSync' in ServiceWorkerRegistration.prototype

const getRegistration = async () => {
  if (!('serviceWorker' in navigator)) return null
  return (await navigator.serviceWorker.getRegistration()) || null
}

/** App Android: pede a permissão de notificação (só pergunta na primeira vez) */
const requestNativePermission = () =>
  new Promise(resolve => {
    const off = onNative('notifications', ({ granted }) => {
      off()
      resolve(granted)
    })
    native.requestNotifications()
  })

export function useReminder() {
  const store = useBibleStore()
  const { referenceName, findBook } = useBooks()

  /** Referências dos próximos dias, para o texto da notificação */
  const upcoming = () => {
    const result = {}
    for (let index = 0; index < UPCOMING_DAYS; index++) {
      const key = addDays(dayKey(), index)
      const ref = dailyVerseRef(key)
      const verse = ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse
      result[key] = referenceName(ref.book_number, ref.chapter, verse)
    }
    return result
  }

  /** App Android: texto dos versículos dos próximos dias, na versão escolhida */
  const verseTexts = async () => {
    const result = {}
    for (let index = 0; index < VERSE_TEXT_DAYS; index++) {
      const key = addDays(dayKey(), index)
      const ref = dailyVerseRef(key)
      const end = ref.verse_end || ref.verse
      const verses = (await loadChapter(store.version, ref.book_number, ref.chapter))
        .filter(v => v.verse >= ref.verse && v.verse <= end)
      if (!verses.length) continue
      const range = ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse
      const label = `${referenceName(ref.book_number, ref.chapter, range)} ${store.version}`
      const text = verses.map(v => verseToPlain(v.text)).join(' ')
      const url = window.location.origin + bibleUrl(findBook(ref.book_number), ref.chapter, range)
      result[key] = { ref: label, text, share: `“${text}”\n${label}\n${url}` }
    }
    return result
  }

  /** Grava o que o service worker precisa saber (ele não lê o localStorage) */
  const syncState = async () => {
    const state = {
      enabled: store.reminderEnabled,
      time: store.reminderTime,
      silent: store.reminderSilent,
      lastRead: store.readingDays.at(-1) || null,
      streak: store.streak,
      upcoming: upcoming()
    }
    if (native) {
      state.verse = store.verseNotifications
      state.verses = await verseTexts().catch(() => ({}))
      return native.setReminder(JSON.stringify(state))
    }
    if (!('caches' in window)) return
    const cache = await caches.open(STATE_CACHE)
    const previous = await cache.match(STATE_URL).then(r => r?.json()).catch(() => null)
    state.lastNotified = previous?.lastNotified || null
    await cache.put(STATE_URL, new Response(JSON.stringify(state), { headers: { 'Content-Type': 'application/json' } }))
  }

  /**
   * Liga o lembrete. Resultado: 'ok', 'denied' (notificações bloqueadas),
   * 'install' (precisa instalar o app) ou 'unsupported'.
   */
  const enable = async () => {
    if (native) {
      if (!(await requestNativePermission())) return 'denied'
      store.setReminderEnabled(true)
      await syncState()
      return 'ok'
    }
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

  /** App Android: liga ou desliga o versículo ao longo do dia */
  const setVerseNotifications = async enabled => {
    if (enabled && !(await requestNativePermission())) return 'denied'
    store.setVerseNotifications(enabled)
    await syncState()
    return 'ok'
  }

  const disable = async () => {
    store.setReminderEnabled(false)
    if (native) return syncState()
    const registration = await getRegistration()
    await registration?.periodicSync?.unregister(SYNC_TAG).catch(() => undefined)
    await syncState()
  }

  /** Mostra agora uma notificação igual à do lembrete */
  const test = async () => {
    if (native) {
      if (!(await requestNativePermission())) return false
      await syncState()
      return native.testReminder()
    }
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

  return {
    supported: isNative || canSync(),
    notifySupported: isNative || canNotify(),
    syncState,
    enable,
    disable,
    setVerseNotifications,
    test
  }
}
