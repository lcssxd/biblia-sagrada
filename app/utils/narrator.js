import { computed, ref } from 'vue'
import { verseToPlain } from './bibleText'

const MAX_CHUNK = 180

/**
 * Divide o texto em trechos curtos, de preferência na pontuação. Algumas vozes
 * param sozinhas em falas longas, o que interromperia a narração contínua.
 */
export const splitForSpeech = (text, max = MAX_CHUNK) => {
  const chunks = []
  let rest = text.trim()
  while (rest.length > max) {
    const slice = rest.slice(0, max + 1)
    const punctuation = Math.max(...['. ', '; ', ': ', '? ', '! ', ', '].map(mark => slice.lastIndexOf(mark)))
    const space = slice.lastIndexOf(' ')
    const cut = punctuation > max / 3 ? punctuation + 1 : space > 0 ? space : max
    chunks.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) chunks.push(rest)
  return chunks
}

/**
 * Narrador: lê uma lista de versículos, um por vez.
 * Pausar cancela a fala e continuar recomeça o versículo atual, porque o
 * "pause" nativo não funciona no Chrome do Android.
 *
 * @param speak    (texto, { onEnd, onError }) → começa a falar
 * @param cancel   interrompe a fala
 * @param onFinish ({ manual }) → fim da lista; devolve true se outra lista vem a seguir
 * @param onError  falha da voz (a narração fica pausada)
 */
export function createNarrator({ speak, cancel, onFinish, onError }) {
  const status = ref('idle') // 'idle' | 'playing' | 'paused'
  const current = ref(null) // versículo sendo lido
  let verses = []
  let index = 0
  let intro = ''
  let session = 0 // respostas de falas canceladas são ignoradas

  const interrupt = () => {
    session++
    cancel()
  }

  const stop = () => {
    interrupt()
    verses = []
    intro = ''
    status.value = 'idle'
    current.value = null
  }

  const finish = manual => {
    interrupt()
    verses = []
    if (!onFinish?.({ manual })) stop()
  }

  const speakCurrent = () => {
    interrupt()
    const id = session
    const chunks = splitForSpeech(verseToPlain(verses[index].text))
    if (intro) chunks.unshift(intro)
    const next = () => {
      if (id !== session) return
      const chunk = chunks.shift()
      if (chunk === undefined) return goTo(index + 1, false)
      speak(chunk, {
        onEnd: () => {
          if (id !== session) return
          if (chunk === intro) intro = ''
          next()
        },
        onError: error => {
          if (id !== session) return
          pause()
          onError?.(error)
        }
      })
    }
    next()
  }

  const goTo = (target, manual) => {
    if (!verses.length) return
    if (target >= verses.length) return finish(manual)
    index = Math.max(target, 0)
    if (manual) intro = ''
    current.value = verses[index]
    if (status.value === 'playing') speakCurrent()
  }

  const pause = () => {
    if (status.value !== 'playing') return
    interrupt()
    status.value = 'paused'
  }

  const resume = () => {
    if (status.value !== 'paused') return
    status.value = 'playing'
    if (verses.length) speakCurrent()
  }

  /** Começa uma lista; com "paused", só deixa pronta para continuar */
  const start = (list, options = {}) => {
    interrupt()
    verses = list.filter(v => v.text !== '')
    if (!verses.length) return stop()
    intro = options.intro || ''
    status.value = options.paused ? 'paused' : 'playing'
    goTo(0, false)
  }

  return {
    status,
    current,
    active: computed(() => status.value !== 'idle'),
    playing: computed(() => status.value === 'playing'),
    start,
    stop,
    pause,
    resume,
    next: () => goTo(index + 1, true),
    previous: () => goTo(index - 1, true),
    /** Recomeça o versículo atual (troca de voz ou velocidade) */
    restart: () => { if (status.value === 'playing' && verses.length) speakCurrent() }
  }
}
