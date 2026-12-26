import { computed, ref } from 'vue'
import { verseToWords } from './bibleText'

const MAX_CHUNK = 180
const MAX_JOINED = 1200
const CUT_MARGIN = 60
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

/** Entre versículos emendados, a pausa de ponto-final (longa) vira a de ponto e vírgula */
const softenEnd = text => text.replace(/[.:](?=["'”’)\]]*$)/, ';')

/** Posição no texto falado → nº da palavra */
export const wordAt = (text, charIndex) => (text.slice(0, charIndex + 1).match(/ /g) || []).length

/**
 * Narrador: lê uma lista de versículos, um por vez.
 * Pausar cancela a fala e continuar recomeça na palavra atual, porque o
 * "pause" nativo não funciona no Chrome do Android.
 *
 * @param speak    (texto, { onWord, onEnd, onError }, inícios) → começa a falar; onWord recebe a
 *                 posição no texto. "inícios": onde cada versículo começa, no modo 'queue'
 * @param cancel   interrompe a fala
 * @param canJoin  () → a voz informa cada palavra dita? Então vários versículos vão
 *                 na mesma fala, sem o silêncio que as vozes põem no fim de cada uma.
 *                 'queue': a voz tem fila própria e avisa quando cada versículo começa
 * @param onFinish ({ manual }) → fim da lista; devolve true se outra lista vem a seguir
 * @param onError  falha da voz mesmo depois de tentar de novo (a narração fica pausada)
 */
export function createNarrator({ speak, cancel, canJoin, onFinish, onError }) {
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

  const textFrom = (verseIndex, word) => verseToWords(verses[verseIndex].text).words.slice(word).join(' ')

  /** Falas curtas, só do versículo atual */
  const shortSpeeches = () => {
    let first = position
    const speeches = splitForSpeech(textFrom(index, position)).map(text => {
      const parts = [{ index, first, at: 0, text }]
      first += text.split(' ').length
      return { text, parts }
    })
    if (intro) speeches.unshift({ text: intro, parts: [{ index, first: null, at: 0, text: intro }] })
    return speeches
  }

  /** Uma fala só, do versículo atual em diante */
  const joinedSpeech = queue => {
    const parts = []
    let text = ''
    const add = (value, verseIndex, first) => {
      if (text) text += ' '
      parts.push({ index: verseIndex, first, at: text.length, text: value })
      text += value
    }
    if (intro) add(intro, index, null)
    for (let i = index; i < verses.length; i++) {
      const first = i === index ? position : 0
      const value = textFrom(i, first)
      if (!queue) {
        if (i > index && text.length + value.length > MAX_JOINED) break
        if (i > index) text = softenEnd(text)
      }
      add(value, i, first)
    }
    // Na fila, a fala só termina depois do último versículo: não há o que retomar
    return [{ text, parts, joined: !queue, starts: queue ? parts.map(part => part.at) : undefined }]
  }

  const speakCurrent = (cutPrevious = true) => {
    // Sem "cancel" quando a fala anterior já terminou: ele atrasa a próxima
    if (cutPrevious) interrupt()
    else session++
    const id = session
    const mode = canJoin?.()
    const speeches = mode ? joinedSpeech(mode === 'queue') : shortSpeeches()
    const reach = (part, value) => {
      if (part.index !== index) {
        index = part.index
        current.value = verses[index]
      }
      position = value
      word.value = value
    }
    let speech = null
    const next = () => {
      if (id !== session) return
      speech = speeches.shift()
      if (!speech) return goTo(index + 1, false)
      const { text, parts, joined, starts } = speech
      let heard = 0
      if (parts[0].first !== null) reach(parts[0], parts[0].first)
      speak(text, {
        onWord: charIndex => {
          if (id !== session) return
          heard = charIndex
          const part = parts.findLast(p => p.at <= charIndex)
          if (part.first === null) return
          intro = ''
          reach(part, part.first + wordAt(part.text, charIndex - part.at))
        },
        onEnd: () => {
          if (id !== session) return
          retries = 0
          // A voz parou no meio de uma fala longa: retoma da palavra atual
          if (joined && heard && heard < text.length - CUT_MARGIN) return speakCurrent()
          intro = ''
          index = parts.at(-1).index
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
      }, starts)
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
    if (status.value === 'playing') speakCurrent(manual)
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
