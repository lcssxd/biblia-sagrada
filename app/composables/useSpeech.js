import { useBibleStore } from '~/stores/bible'

/** Leitura em voz alta com as vozes do próprio aparelho (Web Speech API). */
export const SPEECH_RATES = [
  { value: 0.75, name: 'Devagar' },
  { value: 0.95, name: 'Normal' },
  { value: 1.2, name: 'Rápida' },
  { value: 1.5, name: 'Muito rápida' }
]

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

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
  if (speechSupported()) {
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

/*
 * Palavra atual: o ideal é a própria voz avisar ("boundary"). Muitas não avisam
 * (comum no Android e nas vozes online); aí a posição é estimada pelo tempo, com
 * o ritmo medido nas falas anteriores da mesma voz.
 */
const BOUNDARY_KEY = 'speechBoundaryVoices'
const readBoundaryVoices = () => {
  try {
    return JSON.parse(localStorage.getItem(BOUNDARY_KEY)) || []
  } catch {
    return []
  }
}
const voicesWithBoundary = new Set(readBoundaryVoices())
const setBoundary = (voiceKey, value) => {
  if (voicesWithBoundary.has(voiceKey) === value) return
  if (value) voicesWithBoundary.add(voiceKey)
  else voicesWithBoundary.delete(voiceKey)
  try {
    localStorage.setItem(BOUNDARY_KEY, JSON.stringify([...voicesWithBoundary]))
  } catch { /* sem espaço: descobre de novo na próxima vez */ }
}
const rhythm = new Map() // voz → ms por letra na velocidade 1
let estimateTimer = null
const stopEstimate = () => clearInterval(estimateTimer)

export const cancelSpeech = () => {
  stopEstimate()
  if (speechSupported()) window.speechSynthesis.cancel()
}

const chosenVoice = store => voices.value.find(v => v.voiceURI === store.speechVoice) || voices.value[0]

/** A voz escolhida informa cada palavra que diz? */
export const reportsWords = store => voicesWithBoundary.has(chosenVoice(store)?.voiceURI || '')

export const speakWith = (store, text, { onWord, onEnd, onError } = {}) => {
  stopEstimate()
  const voice = chosenVoice(store)
  const own = new SpeechSynthesisUtterance(text)
  utterance = own
  // Avisos atrasados de uma fala cancelada não mexem na estimativa da atual
  const stopOwnEstimate = () => { if (utterance === own) stopEstimate() }
  utterance.lang = voice?.lang || 'pt-BR'
  if (voice) utterance.voice = voice
  utterance.rate = store.speechRate
  // Voz com defeito: "termina" na hora sem ter começado. Sem esta checagem, a
  // narração contínua passaria muda por todos os capítulos
  let started = false
  let reported = false // avisou alguma palavra nesta fala
  let startedAt = 0
  const requestedAt = performance.now()
  const voiceKey = voice?.voiceURI || ''
  const rate = store.speechRate
  utterance.onstart = () => {
    started = true
    startedAt = performance.now()
    if (!onWord || voicesWithBoundary.has(voiceKey)) return
    const msPerChar = (rhythm.get(voiceKey) || 68) / rate
    estimateTimer = setInterval(() => {
      onWord(Math.min(Math.floor((performance.now() - startedAt) / msPerChar), text.length - 1))
    }, 120)
  }
  utterance.onboundary = event => {
    if (!onWord || event.name === 'sentence') return
    reported = true
    setBoundary(voiceKey, true)
    stopEstimate()
    onWord(event.charIndex)
  }
  utterance.onend = () => {
    stopOwnEstimate()
    if (started && !reported && text.length > 30) setBoundary(voiceKey, false)
    if (started && text.length > 30) rhythm.set(voiceKey, ((performance.now() - startedAt) / text.length) * rate)
    if (!started && performance.now() - requestedAt < 100) onError?.('silent')
    else onEnd?.()
  }
  utterance.onerror = event => {
    stopOwnEstimate()
    onError?.(event.error)
  }
  window.speechSynthesis.speak(utterance)
}

/** Fala um exemplo com a voz e a velocidade escolhidas */
export function useSpeechSample() {
  const store = useBibleStore()
  const narration = useNarration()
  let sample = null
  let resumeAfter = false // a narração espera o exemplo terminar

  const finish = () => {
    sample = null
    if (resumeAfter) narration.resume()
    resumeAfter = false
  }

  // Só interrompe o próprio exemplo: o painel também abre durante a narração
  onBeforeUnmount(() => {
    if (sample && sample === utterance) cancelSpeech()
    finish()
  })
  return onError => {
    if (narration.playing.value) resumeAfter = true
    narration.pause()
    cancelSpeech()
    speakWith(store, 'O Senhor é o meu pastor; nada me faltará.', {
      onEnd: finish,
      onError: error => {
        if (error === 'interrupted' || error === 'canceled') return
        onError?.(error)
        finish()
      }
    })
    sample = utterance
  }
}
