import { useBibleStore } from '~/stores/bible'

/** Leitura em voz alta com as vozes do próprio aparelho (Web Speech API). */
export const SPEECH_RATES = [
  { value: 0.75, name: 'Devagar' },
  { value: 0.95, name: 'Normal' },
  { value: 1.2, name: 'Rápida' },
  { value: 1.5, name: 'Muito rápida' }
]

const isSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

const voices = shallowRef([])
let listening = false

const langOf = voice => (voice.lang || '').replace('_', '-').toLowerCase()

/** Vozes em português; as do Brasil primeiro. Chegam aos poucos em alguns navegadores */
const refreshVoices = () => {
  voices.value = window.speechSynthesis
    .getVoices()
    .filter(voice => langOf(voice).startsWith('pt'))
    .sort((a, b) => Number(langOf(b) === 'pt-br') - Number(langOf(a) === 'pt-br'))
}

export function useVoices() {
  if (isSupported()) {
    if (!listening) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
      listening = true
    }
    refreshVoices()
  }

  const options = computed(() => {
    const seen = new Map()
    const ids = new Set()
    return voices.value
      .filter(voice => !ids.has(voice.voiceURI) && ids.add(voice.voiceURI))
      .map(voice => {
        const name = voice.name.replace(/^Microsoft /, '').replace(/ - Portuguese.*$/, '')
        const base = `${name} (${langOf(voice) === 'pt-pt' ? 'Portugal' : 'Brasil'})`
        const count = (seen.get(base) || 0) + 1
        seen.set(base, count)
        return { id: voice.voiceURI, name: count > 1 ? `${base} ${count}` : base }
      })
  })

  return { options }
}

// O navegador pode descartar a fala antes do fim se ninguém guardar a referência
let utterance = null

const speakWith = (store, text, { onEnd, onError } = {}) => {
  const voice = voices.value.find(v => v.voiceURI === store.speechVoice) || voices.value[0]
  utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = voice?.lang || 'pt-BR'
  if (voice) utterance.voice = voice
  utterance.rate = store.speechRate
  // Voz com defeito: "termina" na hora sem ter começado. Sem esta checagem, a
  // narração contínua passaria muda por todos os capítulos
  let started = false
  const requestedAt = performance.now()
  utterance.onstart = () => { started = true }
  utterance.onend = () => {
    if (!started && performance.now() - requestedAt < 100) onError?.('silent')
    else onEnd?.()
  }
  utterance.onerror = event => onError?.(event.error)
  window.speechSynthesis.speak(utterance)
}

/** Fala um exemplo com a voz e a velocidade escolhidas */
export function useSpeechSample() {
  const store = useBibleStore()
  const cancel = () => isSupported() && window.speechSynthesis.cancel()
  onBeforeUnmount(cancel)
  return onError => {
    cancel()
    speakWith(store, 'O Senhor é o meu pastor; nada me faltará.', {
      onError: error => { if (error !== 'interrupted' && error !== 'canceled') onError?.(error) }
    })
  }
}

export function useSpeech({ onFinish, onError } = {}) {
  const store = useBibleStore()
  const supported = isSupported()
  useVoices()

  const narrator = createNarrator({
    speak: (text, handlers) => speakWith(store, text, handlers),
    cancel: () => supported && window.speechSynthesis.cancel(),
    onFinish,
    onError
  })

  watch(() => [store.speechVoice, store.speechRate], narrator.restart)
  // A tela fica ligada durante a narração: com ela apagada, o celular corta a voz
  watch(narrator.playing, playing => { store.narrating = playing })
  onBeforeUnmount(() => {
    narrator.stop()
    store.narrating = false
  })

  return { supported, ...narrator }
}
