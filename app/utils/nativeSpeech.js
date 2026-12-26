/**
 * Voz do Android com a mesma interface da Web Speech API, que não existe dentro
 * do app. Assim a narração usa um código só; aqui ela também fala com o app fora
 * da tela, o que o navegador não permite.
 */
export function createNativeSpeech(bridge, on) {
  class NativeUtterance {
    constructor(text = '') {
      this.text = text
      this.lang = 'pt-BR'
      this.voice = null
      this.rate = 1
      this.starts = [0] // onde começa cada trecho da fila
    }
  }

  let voices = null
  let current = null // { id, utterance }
  let lastId = 0
  const voicesChanged = new Set()

  /** Os nomes do Android são códigos ("pt-br-x-afs-local"): vira "Voz 1", "Voz 2"… */
  const loadVoices = () =>
    JSON.parse(bridge.voices())
      .sort((a, b) =>
        Number(b.preferred) - Number(a.preferred) ||
        Number(a.online) - Number(b.online) ||
        a.id.localeCompare(b.id))
      .map(({ id, lang, online }, index) => ({
        voiceURI: id,
        name: `Voz ${index + 1}${online ? ' · usa internet' : ''}`,
        lang,
        localService: !online
      }))

  on('voices', () => {
    voices = null
    voicesChanged.forEach(handler => handler())
  })

  on('speech', ({ type, id, index, error }) => {
    // Avisos atrasados de uma fala já cancelada
    if (current?.id !== id) return
    const { utterance } = current
    if (type === 'start') return utterance.onstart?.()
    if (type === 'part') return utterance.onpart?.(index)
    if (type === 'word') return utterance.onboundary?.({ name: 'word', charIndex: index })
    current = null
    if (type === 'end') utterance.onend?.()
    else utterance.onerror?.({ error })
  })

  const speechSynthesis = {
    get speaking() {
      return Boolean(current)
    },
    pending: false,
    getVoices: () => (voices ||= loadVoices()),
    speak(utterance) {
      const id = String(++lastId)
      current = { id, utterance }
      const { text, starts, voice, rate } = utterance
      const parts = starts.map((at, i) => ({ at, text: text.slice(at, starts[i + 1]) }))
      bridge.speak(id, JSON.stringify(parts), voice?.voiceURI || '', rate)
    },
    cancel() {
      const previous = current
      current = null
      bridge.cancelSpeech()
      if (previous) queueMicrotask(() => previous.utterance.onerror?.({ error: 'interrupted' }))
    },
    addEventListener: (event, handler) => {
      if (event === 'voiceschanged') voicesChanged.add(handler)
    }
  }

  return { speechSynthesis, SpeechSynthesisUtterance: NativeUtterance }
}
