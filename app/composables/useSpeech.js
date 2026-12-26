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
const misreporting = new Set() // vozes que informam as palavras fora de hora
const rhythm = new Map() // voz → ms por letra na velocidade 1
const DEFAULT_RHYTHM = 68
// Silêncios da voz, em tempo de letras (medidos com vozes em português)
const PUNCTUATION_PAUSE = 6
const FINAL_PAUSE = 10

/** Tempo (em letras) em que cada posição do texto é dita; o último valor é a fala inteira */
const timeline = text => {
  const times = [0]
  for (const char of text.trim()) times.push(times.at(-1) + 1 + (/[,.;:?!]/.test(char) ? PUNCTUATION_PAUSE : 0))
  times.push(times.at(-1) + FINAL_PAUSE)
  return times
}
let estimateTimer = null
const stopEstimate = () => clearInterval(estimateTimer)

export const cancelSpeech = () => {
  stopEstimate()
  if (speechSupported()) window.speechSynthesis.cancel()
}

const chosenVoice = store => voices.value.find(v => v.voiceURI === store.speechVoice) || voices.value[0]

/** A voz escolhida informa cada palavra que diz? */
export const reportsWords = store => voicesWithBoundary.has(chosenVoice(store)?.voiceURI || '')

/**
 * Fala um texto. Com "starts" (só no app Android), cada trecho entra na fila da voz,
 * que avisa quando ele começa a tocar: a posição se acerta a cada trecho.
 */
export const speakWith = (store, text, { onWord, onEnd, onError } = {}, starts) => {
  stopEstimate()
  const voice = chosenVoice(store)
  const own = new SpeechSynthesisUtterance(text)
  utterance = own
  // Avisos atrasados de uma fala cancelada não mexem na estimativa da atual
  const stopOwnEstimate = () => { if (utterance === own) stopEstimate() }
  utterance.lang = voice?.lang || 'pt-BR'
  if (voice) utterance.voice = voice
  utterance.rate = store.speechRate
  if (starts) utterance.starts = starts
  // Voz com defeito: "termina" na hora sem ter começado. Sem esta checagem, a
  // narração contínua passaria muda por todos os capítulos
  let started = false
  const requestedAt = performance.now()
  const voiceKey = voice?.voiceURI || ''
  const rate = store.speechRate

  // Trecho que está tocando (sem "starts", o texto todo)
  let partAt = 0
  let partEnd = text.length
  let partStartedAt = 0
  let partTimes = []
  let lastWord = null // última palavra avisada: { at, time }, a partir do começo do trecho

  const elapsed = () => performance.now() - partStartedAt
  const msPerChar = () => (rhythm.get(voiceKey) || DEFAULT_RHYTHM) / rate

  const estimate = () => {
    stopOwnEstimate()
    const ms = msPerChar()
    estimateTimer = setInterval(() => {
      const next = partTimes.findIndex(time => time * ms > elapsed())
      onWord(Math.min(partAt + (next < 0 ? partTimes.length : next - 1), partEnd - 1))
    }, 120)
  }

  const beginPart = at => {
    stopOwnEstimate()
    partAt = at
    partEnd = starts?.find(start => start > at) ?? text.length
    partStartedAt = performance.now()
    partTimes = timeline(text.slice(partAt, partEnd))
    lastWord = null
    if (!onWord) return
    if (at) onWord(at)
    if (!voicesWithBoundary.has(voiceKey) || misreporting.has(voiceKey)) estimate()
  }

  const endPart = () => {
    stopOwnEstimate()
    const length = partEnd - partAt
    if (!started || !onWord || length <= 30) return
    const duration = elapsed()
    rhythm.set(voiceKey, (duration / partTimes.at(-1)) * rate)
    if (!lastWord) setBoundary(voiceKey, false)
    // A última palavra deve sair perto do fim do trecho; muito antes ou depois, o aviso não serve
    else if (starts && length > 60 && Math.abs(lastWord.at / length - lastWord.time / duration) > 0.25) misreporting.add(voiceKey)
  }

  utterance.onstart = () => {
    started = true
    beginPart(0)
  }
  utterance.onpart = at => {
    endPart()
    beginPart(at)
  }
  utterance.onboundary = event => {
    if (!onWord || event.name === 'sentence' || event.charIndex < partAt) return
    // Palavra de um trecho que ainda não começou a tocar
    if (event.charIndex >= partEnd) return misreporting.add(voiceKey)
    lastWord = { at: event.charIndex - partAt, time: elapsed() }
    if (misreporting.has(voiceKey)) return
    // Já "disse" muito mais do que daria tempo: está avisando antes de falar
    if (starts && lastWord.at > 30 && lastWord.time < partTimes[lastWord.at] * msPerChar() / 3) {
      misreporting.add(voiceKey)
      return estimate()
    }
    setBoundary(voiceKey, true)
    stopEstimate()
    onWord(event.charIndex)
  }
  utterance.onend = () => {
    endPart()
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
