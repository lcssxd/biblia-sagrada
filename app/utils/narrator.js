import { computed, ref } from 'vue'
import { verseToWords } from './bibleText'

const MAX_CHUNK = 180
const MAX_RETRIES = 3
const RETRY_DELAY = 250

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

/** Posição no texto falado → nº da palavra */
export const wordAt = (text, charIndex) => (text.slice(0, charIndex + 1).match(/ /g) || []).length

/**
 * Narrador: lê uma lista de versículos, um por vez.
 * Pausar cancela a fala e continuar recomeça na palavra atual, porque o
 * "pause" nativo não funciona no Chrome do Android.
 *
 * @param speak    (texto, { onWord, onEnd, onError }) → começa a falar; onWord recebe a posição no texto
 * @param cancel   interrompe a fala
 * @param onFinish ({ manual }) → fim da lista; devolve true se outra lista vem a seguir
 * @param onError  falha da voz mesmo depois de tentar de novo (a narração fica pausada)
 */
export function createNarrator({ speak, cancel, onFinish, onError }) {
  const status = ref('idle') // 'idle' | 'playing' | 'paused'
  const current = ref(null) // versículo sendo lido
  const word = ref(null) // nº da palavra sendo lida
  let verses = []
  let index = 0
  let position = 0 // palavra em que a leitura (re)começa
  let intro = ''
  let retries = 0 // falhas seguidas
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
    word.value = null
  }

  const finish = manual => {
    interrupt()
    verses = []
    word.value = null
    if (!onFinish?.({ manual })) stop()
  }

  const speakCurrent = () => {
    interrupt()
    const id = session
    let first = position
    const chunks = splitForSpeech(verseToWords(verses[index].text).words.slice(position).join(' ')).map(text => {
      const chunk = { text, first }
      first += text.split(' ').length
      return chunk
    })
    if (intro) chunks.unshift({ text: intro, first: null })
    const reach = value => {
      position = value
      word.value = value
    }
    const next = () => {
      if (id !== session) return
      const chunk = chunks.shift()
      if (chunk === undefined) return goTo(index + 1, false)
      if (chunk.first !== null) reach(chunk.first)
      speak(chunk.text, {
        onWord: charIndex => {
          if (id === session && chunk.first !== null) reach(chunk.first + wordAt(chunk.text, charIndex))
        },
        onEnd: () => {
          if (id !== session) return
          retries = 0
          if (chunk.first === null) intro = ''
          next()
        },
        onError: error => {
          if (id !== session) return
          // Voz cortada (troca de voz, outro app…): retoma da palavra atual sem avisar
          if (retries++ < MAX_RETRIES) {
            setTimeout(() => { if (id === session) speakCurrent() }, RETRY_DELAY)
            return
          }
          pause()
          onError?.(error)
        }
      })
    }
    next()
  }

  const goTo = (target, manual, fromWord = 0) => {
    if (!verses.length) return
    if (target >= verses.length) return finish(manual)
    index = Math.max(target, 0)
    if (manual) intro = ''
    position = fromWord
    word.value = fromWord || null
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
    retries = 0
    if (verses.length) speakCurrent()
  }

  /**
   * Começa uma lista, do início ou de um versículo ("from") e palavra ("word").
   * Com "paused", só deixa pronta para continuar.
   */
  const start = (list, options = {}) => {
    interrupt()
    verses = list.filter(v => v.text !== '')
    if (!verses.length) return stop()
    retries = 0
    intro = options.intro || ''
    status.value = options.paused ? 'paused' : 'playing'
    // Em outra versão o versículo pode estar agrupado com o anterior
    const from = options.from ? verses.filter(v => v.verse <= options.from.verse).length - 1 : 0
    goTo(Math.max(from, 0), false, options.word || 0)
  }

  return {
    status,
    current,
    word,
    /** Lista terminada, esperando a próxima (capítulo carregando) */
    waiting: () => status.value !== 'idle' && !verses.length,
    active: computed(() => status.value !== 'idle'),
    playing: computed(() => status.value === 'playing'),
    start,
    stop,
    pause,
    resume,
    next: () => goTo(index + 1, true),
    previous: () => goTo(index - 1, true),
    /** Recomeça na palavra atual (troca de voz ou velocidade) */
    restart: () => { if (status.value === 'playing' && verses.length) speakCurrent() }
  }
}
