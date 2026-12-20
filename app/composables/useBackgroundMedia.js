/**
 * Segundo plano: o navegador costuma congelar páginas escondidas, mas não as que
 * tocam áudio. Um áudio mudo em repetição acompanha a narração e também faz o
 * sistema mostrar os controles de mídia (notificação, tela bloqueada, fones).
 * Não é garantia: alguns aparelhos cortam a voz mesmo assim.
 */
const SECONDS = 10 // áudios muito curtos não ganham controles de mídia
const SAMPLE_RATE = 8000

const silentAudioUrl = () => {
  const size = SECONDS * SAMPLE_RATE
  const buffer = new ArrayBuffer(44 + size)
  const view = new DataView(buffer)
  const text = (offset, value) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + size, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, SAMPLE_RATE, true)
  view.setUint32(28, SAMPLE_RATE, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true) // 8 bits: 128 é o silêncio
  text(36, 'data')
  view.setUint32(40, size, true)
  new Uint8Array(buffer, 44).fill(128)
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }))
}

/** App Android: o serviço nativo mantém a narração e mostra os controles */
function useNativeMedia(handlers) {
  let status = 'idle'
  let title = ''
  let scheduled = false

  onNative('media', ({ action }) => handlers[action]?.())

  // Estado e título costumam mudar juntos: um aviso só
  const send = () => {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      native.setNarration(status, title)
    })
  }

  return {
    setStatus: value => {
      status = value
      send()
    },
    setTitle: value => {
      title = value
      if (status !== 'idle') send()
    }
  }
}

export function useBackgroundMedia(handlers) {
  if (native) return useNativeMedia(handlers)

  const session = navigator.mediaSession
  let audio = null

  const setHandlers = enabled => {
    for (const [action, handler] of Object.entries(handlers)) {
      try {
        session?.setActionHandler(action, enabled ? () => handler() : null)
      } catch { /* ação não suportada neste navegador */ }
    }
  }

  const setTitle = title => {
    if (!session || !title || !window.MediaMetadata) return
    session.metadata = new MediaMetadata({
      title,
      artist: 'Bíblia Sagrada',
      artwork: [{ src: '/favicon.ico', type: 'image/x-icon' }]
    })
  }

  const setStatus = status => {
    if (status === 'playing') {
      if (!audio) {
        audio = new Audio(silentAudioUrl())
        audio.loop = true
      }
      // Sem permissão para tocar, a narração funciona do mesmo jeito com o app aberto
      audio.play().catch(() => undefined)
    } else {
      audio?.pause()
    }
    setHandlers(status !== 'idle')
    if (!session) return
    session.playbackState = status === 'idle' ? 'none' : status
    if (status === 'idle') session.metadata = null
  }

  return { setTitle, setStatus }
}
