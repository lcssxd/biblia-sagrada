/**
 * "Manter a tela ligada" (Screen Wake Lock API).
 * O navegador solta o bloqueio sempre que o app sai da tela (troca de app,
 * tela bloqueada); por isso ele é pedido de novo quando o app volta.
 * Suporte: Chrome/Edge no Android e computador; Safari/PWA no iPhone (iOS 16.4+).
 */
const supported = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator

let sentinel = null
let requesting = false
let wanted = false
let listening = false

const active = ref(false)

async function acquire() {
  if (!wanted || !supported() || sentinel || requesting || document.visibilityState !== 'visible') return
  requesting = true
  try {
    const lock = await navigator.wakeLock.request('screen')
    // Desligado enquanto o pedido estava em andamento
    if (!wanted) return lock.release()
    sentinel = lock
    active.value = true
    lock.addEventListener('release', () => {
      if (sentinel === lock) sentinel = null
      active.value = Boolean(sentinel)
    })
  } catch (error) {
    // Ex.: modo de economia de bateria; tenta de novo quando o app voltar
    console.warn('Não foi possível manter a tela ligada:', error?.message || error)
  } finally {
    requesting = false
  }
}

async function release() {
  const current = sentinel
  sentinel = null
  active.value = false
  await current?.release().catch(() => undefined)
}

const onVisibility = () => {
  if (document.visibilityState === 'visible') acquire()
}

// Alguns navegadores só liberam depois de um toque na tela
const onInteraction = () => {
  if (wanted && !sentinel) acquire()
}

export function useWakeLock() {
  /** Liga ou desliga (segue a preferência do usuário) */
  const setEnabled = enabled => {
    if (native) return native.setKeepAwake(Boolean(enabled))
    wanted = Boolean(enabled)
    if (!supported()) return
    if (!listening) {
      document.addEventListener('visibilitychange', onVisibility)
      document.addEventListener('pointerdown', onInteraction, { passive: true })
      listening = true
    }
    wanted ? acquire() : release()
  }

  return { supported: supported(), active, setEnabled }
}
