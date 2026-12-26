import { useBibleStore } from '~/stores/bible'
import { cancelSpeech, reportsWords, speakWith, speechSupported, useVoices } from './useSpeech'
import { chapterAfter, loadChapter, loadIndex } from './useBibleData'

/**
 * Narração do app inteiro: uma só, que continua ao trocar de página e, quando o
 * aparelho permite, com o app em segundo plano.
 *
 * O Chrome do Android não permite: corta a voz quando a página fica escondida e
 * ignora novos pedidos de fala, sem avisar. Lá a narração pausa ao sair do app e
 * retoma ao voltar, sem controles na notificação (o "play" não teria efeito).
 * O app Android não tem esse limite: usa a voz por um serviço próprio.
 */
const speaksInBackground = () => isNative || !/Android/i.test(navigator.userAgent)
let narration = null

const samePlace = (a, b) => Boolean(a && b) && a.book_number === b.book_number && a.chapter === b.chapter

function createNarration() {
  const store = useBibleStore()
  const toast = useToast()
  const { books } = useBooks()
  useVoices()

  const screen = shallowRef(null) // capítulo aberto na tela { book_number, chapter }
  const heading = shallowRef(null) // capítulo da narração para onde a tela está indo
  const focusRequest = ref(0) // pedido para rolar até o versículo narrado
  let onAdvance = null // a página da Bíblia acompanha a troca de capítulo
  let cutInBackground = false

  const narrator = createNarrator({
    speak: (text, handlers, starts) => speakWith(store, text, handlers, starts),
    cancel: cancelSpeech,
    canJoin: () => (isNative ? 'queue' : reportsWords(store)),
    onFinish: ({ manual }) => {
      if (!manual && !store.speechContinuous) return false
      continueNext()
      return true
    },
    onError: error => {
      console.error('Erro na narração:', error)
      // Em segundo plano o aparelho pode cortar a voz: retoma quando o app voltar
      if (document.hidden) cutInBackground = true
      else toast.error('A voz parou de responder. Toque em continuar ou escolha outra voz.')
    }
  })
  const { current, playing, active } = narrator

  const bookOf = place => books.find(b => b.book_number === place.book_number)

  /** A tela está (ou está chegando) no capítulo narrado? */
  const following = computed(() => samePlace(heading.value || screen.value, current.value))

  const label = computed(() => {
    const verseItem = current.value
    return verseItem ? `${bookOf(verseItem)?.name} ${verseItem.chapter}:${verseItem.verse}` : ''
  })

  const fail = error => {
    console.error(error)
    narrator.stop()
    toast.error('Não foi possível carregar o capítulo da narração')
  }

  async function continueNext() {
    const from = current.value
    try {
      const target = chapterAfter(await loadIndex(store.version), from.book_number, from.chapter)
      // Nesse meio-tempo pode ter parado ou ido para outro ponto
      if (!narrator.waiting()) return
      if (!target) return narrator.stop()
      // Quem está em outro capítulo ou página continua onde está
      if (following.value && onAdvance) {
        heading.value = { book_number: target.book.book_number, chapter: target.chapter }
        onAdvance(target)
      }
      const verses = await loadChapter(store.version, target.book.book_number, target.chapter)
      if (!narrator.waiting()) return
      narrator.start(verses, {
        intro: `${target.book.name}, capítulo ${target.chapter}.`,
        paused: !playing.value
      })
    } catch (error) {
      if (narrator.waiting()) fail(error)
    }
  }

  /** Trocou a versão: continua no mesmo versículo, com o texto novo */
  const reload = async () => {
    const version = store.version
    try {
      while (active.value) {
        const at = current.value
        const verses = await loadChapter(version, at.book_number, at.chapter)
        if (version !== store.version || !active.value) return
        if (!samePlace(at, current.value)) continue
        return narrator.start(verses, { from: current.value, paused: !playing.value })
      }
    } catch (error) {
      if (version === store.version && active.value) fail(error)
    }
  }

  watch(() => store.version, reload)
  watch(() => [store.speechVoice, store.speechRate], narrator.restart)
  // A tela fica ligada durante a narração: com ela apagada, muitos celulares cortam a voz
  watch(playing, value => { store.narrating = value })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!speaksInBackground() && playing.value) {
        cutInBackground = true
        narrator.pause()
      }
      return
    }
    if (cutInBackground) {
      cutInBackground = false
      return narrator.resume()
    }
    // O aparelho pode ter calado a voz sem avisar
    setTimeout(() => {
      const { speaking, pending } = window.speechSynthesis
      if (!document.hidden && playing.value && !speaking && !pending) narrator.restart()
    }, 800)
  })

  if (speaksInBackground()) {
    const background = useBackgroundMedia({
      play: narrator.resume,
      pause: narrator.pause,
      stop: narrator.stop,
      nexttrack: narrator.next,
      previoustrack: narrator.previous
    })
    watch(narrator.status, background.setStatus)
    watch(label, background.setTitle)
  }

  return {
    supported: speechSupported(),
    ...narrator,
    label,
    following,
    focusRequest,
    /** A página da Bíblia informa o que está na tela (null ao sair) */
    setScreen: place => {
      screen.value = place
      heading.value = null
    },
    setOnAdvance: handler => { onAdvance = handler },
    /** Mostra o versículo narrado, abrindo o capítulo se preciso */
    show: () => {
      const verseItem = current.value
      if (!verseItem) return
      if (following.value) focusRequest.value++
      else navigateTo(bibleUrl(bookOf(verseItem), verseItem.chapter))
    }
  }
}

export function useNarration() {
  // Escopo próprio: não é encerrado quando uma página sai
  narration ||= effectScope(true).run(createNarration)
  return narration
}
