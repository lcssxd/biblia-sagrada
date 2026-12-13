/**
 * Leitura em voz alta com a voz do próprio aparelho (Web Speech API).
 * Lê um versículo por vez — assim dá para destacar o que está sendo lido e
 * evita o corte de falas longas que alguns navegadores têm.
 */
export function useSpeech() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const playing = ref(false)
  const current = ref(null) // versículo sendo lido

  let queue = []
  let session = 0

  const pickVoice = () => {
    const voices = window.speechSynthesis.getVoices()
    return voices.find(v => v.lang === 'pt-BR') || voices.find(v => v.lang?.toLowerCase().startsWith('pt')) || null
  }

  const stop = () => {
    if (!supported) return
    session++
    queue = []
    playing.value = false
    current.value = null
    window.speechSynthesis.cancel()
  }

  const speakNext = id => {
    if (id !== session) return
    const verse = queue.shift()
    if (!verse) {
      playing.value = false
      current.value = null
      return
    }
    current.value = verse
    const utterance = new SpeechSynthesisUtterance(verseToPlain(verse.text))
    utterance.lang = 'pt-BR'
    const voice = pickVoice()
    if (voice) utterance.voice = voice
    utterance.rate = 0.95
    utterance.onend = () => speakNext(id)
    utterance.onerror = event => {
      // "interrupted"/"canceled" acontecem ao parar de propósito
      if (event.error !== 'interrupted' && event.error !== 'canceled') console.error('Erro na leitura:', event.error)
      if (id === session) stop()
    }
    window.speechSynthesis.speak(utterance)
  }

  /** Lê os versículos em ordem */
  const play = verses => {
    if (!supported) return
    stop()
    queue = verses.filter(v => v.text !== '')
    if (!queue.length) return
    playing.value = true
    speakNext(session)
  }

  onBeforeUnmount(stop)

  return { supported, playing, current, play, stop }
}
