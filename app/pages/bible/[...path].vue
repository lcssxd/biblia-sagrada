<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between gap-2">
      <button
        class="flex min-w-0 items-center space-x-2 outline-hidden"
        :class="view.book ? 'cursor-pointer' : 'cursor-default'"
        @click.prevent="goUp"
      >
        <AppIcon v-if="view.book" name="arrow-long-left" class="size-5" />
        <h1 class="truncate">{{ currentName }}</h1>
      </button>
      <Transition name="fade" mode="out-in">
        <div v-if="view.book && view.chapter && selected.length" class="flex items-center gap-1">
          <span class="mr-1 text-sm font-normal whitespace-nowrap opacity-75" aria-live="polite">
            {{ selected.length }} {{ selected.length === 1 ? 'selecionado' : 'selecionados' }}
          </span>
          <button class="icon-btn" title="Selecionar todos" aria-label="Selecionar todos" @click.prevent="selectAllVerses">
            <AppIcon name="select-all" class="size-5" />
          </button>
          <button class="icon-btn" title="Cancelar seleção" aria-label="Cancelar seleção" @click.prevent="clearSelection">
            <AppIcon name="x-mark" class="size-5" />
          </button>
        </div>
        <button
          v-else-if="view.chapter && speech.supported && !(speech.active.value && following)"
          class="icon-btn"
          title="Ouvir capítulo"
          aria-label="Ouvir capítulo"
          @click.prevent="listenChapter"
        >
          <AppIcon name="speaker-wave" class="size-5" />
        </button>
        <span v-else-if="view.book && !view.chapter" class="text-sm font-normal whitespace-nowrap opacity-75">
          {{ chapterCount }} capítulos
        </span>
        <button
          v-else-if="!view.book"
          class="outline-hidden"
          :title="isGrid ? 'Mostrar em lista' : 'Mostrar em grade'"
          :aria-label="isGrid ? 'Mostrar livros em lista' : 'Mostrar livros em grade'"
          @click.prevent="store.setBooksLayout(isGrid ? 'list' : 'grid')"
        >
          <AppIcon :name="isGrid ? 'list-bullet' : 'squares-2x2'" class="size-5" />
        </button>
      </Transition>
    </Header>

    <!-- Localizador de livros / referências -->
    <div v-if="!view.book" class="relative text-color">
      <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <AppIcon name="magnifying-glass" class="size-5" />
      </span>
      <input
        ref="locatorInput"
        v-model="locator"
        type="search"
        class="input-field border-b-0"
        placeholder="Localizar livro"
        autocomplete="off"
        enterkeyhint="go"
        aria-label="Localizar livro"
        @keydown.enter.prevent="openFirstResult"
      >
    </div>

    <div
      ref="scroller"
      class="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
      @touchmove.passive="scrolledAt = Date.now()"
      @wheel.passive="scrolledAt = Date.now()"
    >
      <Loading v-if="loading" />
      <Transition v-else :name="transitionName" mode="out-in" appear @enter="onEnter" @after-enter="transitionName = 'fade'">
        <div :key="viewKey" class="min-h-full">
          <!-- Lista de livros -->
          <template v-if="!view.book">
            <template v-if="locator.trim()">
              <div v-if="isGrid" class="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-3">
                <button
                  v-for="book in locatedBooks"
                  :key="book.book_number"
                  class="btn-tile"
                  @click.prevent="selectBook(book)"
                >{{ book.name }}</button>
              </div>
              <div v-else class="divider-y">
                <button
                  v-for="book in locatedBooks"
                  :key="book.book_number"
                  class="flex items-center justify-between p-2 text-left outline-hidden select-none"
                  @click.prevent="selectBook(book)"
                >
                  <span>{{ book.name }}</span>
                  <span class="text-sm text-muted">{{ book.book_number <= 460 ? 'Antigo' : 'Novo' }} Testamento</span>
                </button>
              </div>
              <p v-if="!locatedBooks.length" class="p-2 text-center text-muted">
                Nenhum livro encontrado
              </p>
            </template>
            <div v-else class="flex flex-col">
              <div v-for="testament in testaments" :key="testament.name" :class="isGrid ? 'flex flex-col' : 'divider-y'">
                <h2 class="title sticky top-0 z-10">{{ testament.name }}</h2>
                <div v-if="isGrid" class="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-3">
                  <button
                    v-for="book in testament.books"
                    :key="book.book_number"
                    class="btn-tile"
                    @click.prevent="selectBook(book)"
                  >{{ book.name }}</button>
                </div>
                <template v-else>
                  <button
                    v-for="book in testament.books"
                    :key="book.book_number"
                    class="p-2 text-left font-normal outline-hidden select-none"
                    @click.prevent="selectBook(book)"
                  >{{ book.name }}</button>
                </template>
              </div>
            </div>
          </template>

          <!-- Capítulos -->
          <div v-else-if="!view.chapter" class="grid grid-cols-5 gap-1.5 p-2 sm:grid-cols-8">
            <button
              v-for="chapter in chapterCount"
              :key="chapter"
              class="btn-tile"
              @click.prevent="openChapter(chapter)"
            >{{ chapter }}</button>
          </div>

          <!-- Versículos -->
          <div v-else class="flex min-h-full flex-col" :class="{ narrating: speech.active.value }" :data-view="viewKey">
            <div class="mb-auto flex flex-col" :class="{ 'text-justify': store.justify }" :style="{ lineHeight: store.lineHeightValue }">
              <template v-for="block in blocks" :key="block.key">
                <template v-for="(story, i) in block.stories" :key="`story-${i}`">
                  <span v-if="story.title" class="text-color-title mt-5 px-2 text-center font-bold select-none">
                    {{ story.title }}
                  </span>
                  <span v-if="story.refs.length" class="cross-ref px-2">({{ story.refs.join('; ') }})</span>
                </template>

                <!-- Texto corrido: versículos em parágrafo -->
                <p v-if="store.paragraphMode && block.verses.length" class="px-2">
                  <template v-for="verseItem in block.verses" :key="verseItem.verse">
                    <span
                      :id="`verse-${verseItem.verse}`"
                      class="verse-inline outline-hidden select-none"
                      :class="verseClasses(verseItem)"
                      role="button"
                      tabindex="0"
                      :aria-pressed="isSelected(verseItem)"
                      @click="onVerseClick($event, verseItem)"
                      @keydown.enter.space.prevent="toggleVerse(verseItem)"
                    >
                      <span class="superscript">{{ verseItem.verse }}</span>
                      {{ ' ' }}<span v-html="verseHtml(verseItem)" />
                      <span
                        v-if="store.markOf(verseItem)?.note"
                        role="button"
                        tabindex="0"
                        title="Ver anotação"
                        aria-label="Ver anotação"
                        @click.stop="openMark([verseItem])"
                        @keydown.enter.space.stop.prevent="openMark([verseItem])"
                      ><AppIcon name="chat" class="note-icon" /></span>
                    </span>{{ ' ' }}
                  </template>
                </p>

                <!-- Um versículo por linha -->
                <template v-else>
                  <button
                    v-for="verseItem in block.verses"
                    :id="`verse-${verseItem.verse}`"
                    :key="verseItem.verse"
                    class="px-2 text-left outline-hidden transition duration-100 select-none"
                    :class="verseClasses(verseItem)"
                    :aria-pressed="isSelected(verseItem)"
                    @click.prevent="onVerseClick($event, verseItem)"
                  >
                    <span class="superscript">{{ verseItem.verse }}</span>
                    {{ ' ' }}<span v-html="verseHtml(verseItem)" />
                    <span
                      v-if="store.markOf(verseItem)?.note"
                      role="button"
                      tabindex="0"
                      title="Ver anotação"
                      aria-label="Ver anotação"
                      @click.stop.prevent="openMark([verseItem])"
                      @keydown.enter.space.stop.prevent="openMark([verseItem])"
                    ><AppIcon name="chat" class="note-icon" /></span>
                  </button>
                </template>
              </template>
              <p class="mt-5 mb-2 px-2 text-center text-muted select-none">{{ copyright(store.version) }}</p>
            </div>

            <div class="pointer-events-none sticky bottom-3 px-3 pt-2">
              <Transition name="fade" mode="out-in">
                <!-- Ações dos versículos selecionados -->
                <div v-if="selected.length" class="selection-bar" role="toolbar" aria-label="Ações dos versículos selecionados">
                  <!-- Em telas bem estreitas ficam só os ícones (o nome continua para leitores de tela) -->
                  <button class="selection-bar-btn" title="Copiar" @click.prevent="copySelected">
                    <AppIcon name="copy" class="size-5" /><span class="selection-bar-label">Copiar</span>
                  </button>
                  <button class="selection-bar-btn" title="Compartilhar" @click.prevent="sheet = 'share'">
                    <AppIcon name="share" class="size-5" /><span class="selection-bar-label">Compartilhar</span>
                  </button>
                  <button
                    class="selection-bar-btn"
                    :title="store.isFavorite(selected[0]) ? 'Remover dos favoritos' : 'Favoritar'"
                    @click.prevent="favoriteSelected"
                  >
                    <AppIcon :name="store.isFavorite(selected[0]) ? 'bookmark-slash' : 'bookmark'" class="size-5" />
                    <span class="selection-bar-label">{{ store.isFavorite(selected[0]) ? 'Remover' : 'Favoritar' }}</span>
                  </button>
                  <button class="selection-bar-btn" title="Marcar" @click.prevent="openMark()">
                    <AppIcon name="swatch" class="size-5" /><span class="selection-bar-label">Marcar</span>
                  </button>
                  <button class="selection-bar-btn" title="Comparar versões" @click.prevent="openCompare">
                    <AppIcon name="arrows-right-left" class="size-5" /><span class="selection-bar-label">Comparar</span>
                  </button>
                </div>
                <!-- Anterior/próximo: atravessa livros; desabilita só em Gênesis 1 e Apocalipse 22 -->
                <div v-else class="flex w-full items-center justify-between">
                  <button
                    class="btn-prev-next pointer-events-auto"
                    :disabled="!previousChapter"
                    :title="previousChapter?.label"
                    :aria-label="previousChapter ? `Capítulo anterior: ${previousChapter.label}` : 'Não há capítulo anterior'"
                    @click.prevent="goToChapter(previousChapter, 'prev')"
                  ><AppIcon name="chevron-left" class="size-5" /></button>
                  <button
                    class="btn-prev-next pointer-events-auto"
                    :disabled="!nextChapter"
                    :title="nextChapter?.label"
                    :aria-label="nextChapter ? `Próximo capítulo: ${nextChapter.label}` : 'Não há próximo capítulo'"
                    @click.prevent="goToChapter(nextChapter, 'next')"
                  ><AppIcon name="chevron-right" class="size-5" /></button>
                </div>
              </Transition>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Controles da narração: fora da rolagem, continuam ao trocar de capítulo -->
    <div v-if="speech.active.value" class="player-bar" role="toolbar" aria-label="Controles da narração">
      <button class="max-w-full truncate px-2 pt-1 font-semibold" title="Ir para o versículo narrado" @click.prevent="goToNarrated">{{ narrationLabel }}</button>
      <div class="flex items-center justify-center gap-2">
        <button class="icon-btn" title="Versículo anterior" aria-label="Versículo anterior" @click.prevent="speech.previous()">
          <AppIcon name="skip-previous" class="size-5" />
        </button>
        <button
          class="icon-btn"
          :title="speech.playing.value ? 'Pausar' : 'Continuar'"
          :aria-label="speech.playing.value ? 'Pausar narração' : 'Continuar narração'"
          @click.prevent="speech.playing.value ? speech.pause() : speech.resume()"
        ><AppIcon :name="speech.playing.value ? 'pause' : 'play'" class="size-6" /></button>
        <button class="icon-btn" title="Próximo versículo" aria-label="Próximo versículo" @click.prevent="speech.next()">
          <AppIcon name="skip-next" class="size-5" />
        </button>
        <button class="icon-btn" title="Parar" aria-label="Parar narração" @click.prevent="speech.stop()">
          <AppIcon name="stop" class="size-6" />
        </button>
        <button class="icon-btn" title="Voz e velocidade" aria-label="Opções da narração" @click.prevent="sheet = 'narration'">
          <AppIcon name="cog-8-tooth" class="size-5" />
        </button>
      </div>
    </div>

    <BottomSheet :open="sheet === 'narration'" title="Narração" @close="sheet = null">
      <NarrationOptions />
    </BottomSheet>

    <!-- Marcar: cor e anotação -->
    <BottomSheet :open="sheet === 'mark'" :title="markTitle" @close="sheet = null">
      <div class="flex flex-col gap-4">
        <div>
          <p class="mb-2 text-sm text-muted select-none">Cor</p>
          <div class="flex flex-wrap gap-3">
            <button
              v-for="color in db.markColors"
              :key="color.id"
              class="mark-swatch"
              :class="`mark-${color.id}`"
              :title="color.name"
              :aria-label="`Cor ${color.name.toLowerCase()}`"
              :aria-pressed="markDraft.color === color.id"
              @click.prevent="markDraft.color = markDraft.color === color.id ? null : color.id"
            ><AppIcon v-if="markDraft.color === color.id" name="check" class="size-5" /></button>
            <button
              class="mark-swatch border-gray-300! dark:border-gray-500! old:border-brown-300!"
              title="Sem cor"
              aria-label="Sem cor"
              :aria-pressed="!markDraft.color"
              @click.prevent="markDraft.color = null"
            ><AppIcon name="x-mark" class="size-5 opacity-60" /></button>
          </div>
        </div>
        <label class="flex flex-col gap-2">
          <span class="text-sm text-muted select-none">Anotação</span>
          <textarea
            v-model="markDraft.note"
            class="textarea-field"
            rows="4"
            maxlength="2000"
            placeholder="Escreva uma anotação…"
          />
        </label>
        <div class="flex justify-end gap-2">
          <button class="btn-secondary" @click.prevent="sheet = null">Cancelar</button>
          <button class="btn-primary" @click.prevent="saveMark">Salvar</button>
        </div>
      </div>
    </BottomSheet>

    <!-- Compartilhar: texto e link, ou imagem -->
    <BottomSheet :open="sheet === 'share'" :title="`Compartilhar ${selectionLabel}`" @close="sheet = null">
      <div class="flex flex-col gap-2">
        <button class="share-option" @click.prevent="shareSelected">
          <AppIcon name="share" class="size-6 shrink-0" />
          <span class="min-w-0 text-left">
            <span class="block font-semibold">Texto e link</span>
            <span class="block text-sm text-muted">O texto com a referência e o link da passagem</span>
          </span>
        </button>
      </div>
      <p class="mt-4 mb-2 text-sm text-muted select-none">Como imagem, nas cores do tema</p>
      <ImageFormatOptions @select="shareSelectedImage" />
    </BottomSheet>

    <!-- Comparar versões -->
    <BottomSheet :open="sheet === 'compare'" :title="`Comparar ${compareLabel}`" @close="sheet = null">
      <p v-if="compareLoading" class="py-6 text-center text-muted">Carregando versões…</p>
      <div v-else class="divider-y">
        <div v-for="row in compareRows" :key="row.version" class="py-3">
          <p class="mb-1 text-sm font-semibold select-none">
            {{ row.version }} <span class="font-normal text-muted">— {{ row.description }}</span>
          </p>
          <p v-if="row.verses.length" :style="{ lineHeight: store.lineHeightValue }">
            <template v-for="verseItem in row.verses" :key="verseItem.verse">
              <span v-if="row.verses.length > 1" class="superscript">{{ verseItem.verse }}</span>
              {{ ' ' }}<span v-html="verseToHtml(verseItem.text)" />{{ ' ' }}
            </template>
          </p>
          <p v-else class="text-muted">Não disponível nesta versão.</p>
        </div>
      </div>
    </BottomSheet>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

// Mesmo componente para /bible, /bible/joao, /bible/joao/3 e /bible/joao/3/16:
// trocar de capítulo não recria a página (cabeçalho e rolagem ficam estáveis)
definePageMeta({ key: () => 'bible' })

const store = useBibleStore()
const route = useRoute()
const router = useRouter()
const { books, db, findBookBySlug, copyright } = useBooks()
const speech = useSpeech({
  // Fim do capítulo: segue para o próximo (sempre que for pelo botão "próximo")
  onFinish: ({ manual }) => {
    const from = speech.current.value
    const target = chapterAfter(from.book_number, from.chapter)
    if (!target || (!manual && !store.speechContinuous)) return false
    continueIn(target)
    // Quem está lendo outro capítulo continua onde está
    if (following.value) {
      heading.value = target
      transitionName.value = 'slide-next'
      // "replace": ouvir vários capítulos não enche o histórico do botão voltar
      navigateTo(bibleUrl(target.book, target.chapter), { replace: true })
    }
    return true
  },
  onError: error => {
    console.error('Erro na narração:', error)
    toast.error('A voz parou de responder. Toque em continuar ou escolha outra voz.')
  }
})
const { copy } = useCopy()
const toast = useToast()

const loading = ref(true)
const chapterIndex = shallowRef(new Map()) // livro → nº de capítulos
const bookData = shallowRef(null)
const selected = ref([])
const locator = ref('')
const scroller = ref(null)
const transitionName = ref('fade')

/** O que está na tela; só muda depois que os dados do livro chegam (sem piscar) */
const view = shallowRef({ book: null, chapter: null, verses: '' })

const isGrid = computed(() => store.booksLayout === 'grid')

const testaments = [
  { name: 'Antigo Testamento', books: books.filter(b => b.book_number <= 460) },
  { name: 'Novo Testamento', books: books.filter(b => b.book_number > 460) }
]

/* ---------- Endereço → tela ---------- */
const pathParts = computed(() => [].concat(route.params.path || []).filter(Boolean))

let syncToken = 0
const sync = async () => {
  const token = ++syncToken
  const [slug, chapterPart, versesPart = ''] = pathParts.value
  const book = slug ? findBookBySlug(slug) : null
  const chapter = chapterPart ? Number(chapterPart) : null

  try {
    const index = await loadIndex(store.version)
    if (token !== syncToken) return

    // Endereço inválido: volta para o nível válido mais próximo
    if (slug && !book) return navigateTo('/bible', { replace: true })
    const count = book ? index.get(book.book_number) || 0 : 0
    if (chapterPart && (!Number.isInteger(chapter) || chapter < 1 || chapter > count)) {
      return navigateTo(bibleUrl(book), { replace: true })
    }

    const data = chapter ? await loadBook(store.version, book.book_number) : bookData.value
    if (token !== syncToken) return

    const previous = view.value
    chapterIndex.value = index
    bookData.value = data
    view.value = { book, chapter, verses: chapter ? versesPart : '' }

    // Guarda a posição de leitura (o menu "Bíblia" volta para cá)
    store.setBook(book || null)
    store.setChapter(chapter || null)

    // Mesmo capítulo com outros versículos (a transição não roda): rola até eles
    if (previous.book === book && previous.chapter === chapter && versesPart) nextTick(restoreScroll)
  } catch (error) {
    console.error(error)
    if (token === syncToken) {
      toast.error('Não foi possível carregar a versão')
      heading.value = null
    }
  } finally {
    if (token === syncToken) loading.value = false
  }
}

watch([pathParts, () => store.version], sync, { immediate: true })

/* ---------- Dados derivados ---------- */
const chapterCount = computed(() => (view.value.book && chapterIndex.value.get(view.value.book.book_number)) || 0)

const chapterVerses = computed(() => {
  if (!bookData.value || !view.value.chapter) return []
  return bookData.value.chapters.get(view.value.chapter) || []
})

const storiesFor = verseItem => {
  const titles = bookData.value?.storiesByVerse.get(`${verseItem.chapter}:${verseItem.verse}`)
  return titles ? titles.map(title => parseStoryTitle(title, books)).filter(s => s.title || s.refs.length) : []
}

/** Versículos agrupados pelos títulos de seção (o texto corrido quebra o parágrafo neles) */
const blocks = computed(() => {
  const list = []
  let current = null
  for (const verseItem of chapterVerses.value) {
    const stories = storiesFor(verseItem)
    if (!current || stories.length) {
      current = { key: verseItem.verse, stories, verses: [] }
      list.push(current)
    }
    if (verseItem.text !== '') current.verses.push(verseItem)
  }
  return list
})

const verseClasses = verseItem => {
  const color = store.markOf(verseItem)?.color
  return {
    'selected-verse': isSelected(verseItem),
    'favorited-verse': store.isFavorite(verseItem) && !color,
    [`mark-${color}`]: Boolean(color),
    'reading-verse': Boolean(speech.current.value) && keyOf(speech.current.value) === keyOf(verseItem)
  }
}

const currentName = computed(() => {
  const { book, chapter } = view.value
  if (book && chapter) return `${book.name} ${chapter}`
  if (book) return book.name
  return 'Bíblia Sagrada'
})

const viewKey = computed(() => `${view.value.book?.book_number ?? 'books'}-${view.value.chapter ?? 'chapters'}`)

/** Versículos do endereço (ex.: /bible/joao/3/16-18) já vêm selecionados */
const linkedVerses = computed(() => {
  const numbers = parseVerseList(view.value.verses)
  return chapterVerses.value.filter(v => numbers.has(v.verse))
})

watch(view, () => {
  selected.value = [...linkedVerses.value]
  heading.value = null
})

/* ---------- Ouvir o capítulo ---------- */
// A narração não depende da tela: dá para abrir outro capítulo enquanto ela segue
const heading = shallowRef(null) // capítulo da narração para onde a tela está indo
const scrolledAt = ref(0) // última rolagem feita pela pessoa

/** A tela está (ou está chegando) no capítulo narrado? */
const following = computed(() => {
  const verseItem = speech.current.value
  const place = heading.value || view.value
  return Boolean(verseItem) && place.book?.book_number === verseItem.book_number && place.chapter === verseItem.chapter
})

// O texto narrado é o da versão anterior
watch(() => store.version, () => speech.stop())

const listenChapter = () => speech.start(chapterVerses.value)

const continueIn = async target => {
  try {
    const verses = await loadChapter(store.version, target.book.book_number, target.chapter)
    // Nesse meio-tempo pode ter parado ou ido para outro ponto
    if (!speech.waiting()) return
    speech.start(verses, {
      intro: `${target.book.name}, capítulo ${target.chapter}.`,
      paused: !speech.playing.value
    })
  } catch (error) {
    console.error(error)
    if (!speech.waiting()) return
    speech.stop()
    toast.error('Não foi possível carregar o próximo capítulo')
  }
}

const narrationLabel = computed(() => {
  const verseItem = speech.current.value
  if (!verseItem) return ''
  return `${books.find(b => b.book_number === verseItem.book_number)?.name} ${verseItem.chapter}:${verseItem.verse}`
})

/** Só separa as palavras durante a narração, para a leitura normal seguir leve */
const verseHtml = verseItem => (speech.active.value ? verseToWords(verseItem.text).html : verseToHtml(verseItem.text))

/** Narrando, tocar numa palavra leva a narração até ela; o número do versículo seleciona */
const onVerseClick = (event, verseItem) => {
  const target = speech.active.value && event.target.closest?.('[data-word]')
  if (!target) return toggleVerse(verseItem)
  scrolledAt.value = 0
  speech.start(chapterVerses.value, { from: verseItem, word: Number(target.dataset.word) })
}

/** Versículo narrado na tela atual (o capítulo que está saindo também pode estar no DOM) */
const narratedElement = () => {
  const verseItem = speech.current.value
  if (!verseItem || !following.value) return null
  return scroller.value?.querySelector(`[data-view="${verseItem.book_number}-${verseItem.chapter}"] #verse-${verseItem.verse}`)
}

const centerOn = element => {
  const container = scroller.value
  // Rolou há pouco: pode estar procurando outro trecho, não puxa de volta
  if (!container || !element || Date.now() - scrolledAt.value < 5000) return
  const box = container.getBoundingClientRect()
  const rect = element.getBoundingClientRect()
  const top = rect.top - box.top + container.scrollTop - Math.max((box.height - rect.height) / 2, 16)
  container.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' })
}

/** Acompanha a palavra na tela (versículo maior que a tela) */
const followWord = element => {
  const box = scroller.value.getBoundingClientRect()
  const rect = element.getBoundingClientRect()
  if (rect.top < box.top || rect.bottom > box.bottom - 70) centerOn(element)
}

const highlightWord = () => {
  scroller.value?.querySelectorAll('.reading-word').forEach(el => el.classList.remove('reading-word'))
  const word = speech.word.value
  if (word === null) return
  const parts = narratedElement()?.querySelectorAll(`[data-word="${word}"]`) || []
  parts.forEach(el => el.classList.add('reading-word'))
  return parts[0]
}

// "post": as palavras já estão na tela
watch(speech.current, () => centerOn(narratedElement()), { flush: 'post' })
watch([speech.word, speech.current, view], ([, now], [, before]) => {
  const element = highlightWord()
  if (element && now === before) followWord(element)
}, { flush: 'post' })

/** Toque no nome do versículo narrado: volta até ele */
const goToNarrated = () => {
  const verseItem = speech.current.value
  if (!verseItem) return
  scrolledAt.value = 0
  if (following.value) return centerOn(narratedElement())
  const book = books.find(b => b.book_number === verseItem.book_number)
  navigateTo(bibleUrl(book, verseItem.chapter))
}

const onEnter = () => {
  restoreScroll()
  highlightWord()
  if (!linkedVerses.value.length) centerOn(narratedElement())
}

/* ---------- Marcar (cor e anotação) ---------- */
const sheet = ref(null) // 'mark' | 'share' | 'compare' | 'narration' | null
const markTargets = ref([])
const markDraft = reactive({ color: null, note: '' })

const markTitle = computed(() =>
  markTargets.value.length ? `${currentName.value}:${versesReference(markTargets.value)}` : 'Marcar'
)

const openMark = (verses = selected.value) => {
  markTargets.value = [...verses].sort((a, b) => a.verse - b.verse)
  const mark = store.markOf(markTargets.value[0]) || {}
  markDraft.color = mark.color || null
  markDraft.note = mark.note || ''
  sheet.value = 'mark'
}

const saveMark = () => {
  store.setMarkColor(markTargets.value, markDraft.color)
  store.setMarkNote(markTargets.value, markDraft.note)
  sheet.value = null
  toast.success(markDraft.color || markDraft.note.trim() ? 'Marcação salva' : 'Marcação removida')
  clearSelection()
}

/* ---------- Comparar versões ---------- */
const compareRows = shallowRef([])
const compareLoading = ref(false)
const compareLabel = ref('')

const openCompare = async () => {
  const verses = sortedSelection()
  const numbers = new Set(verses.map(v => v.verse))
  const { book, chapter } = view.value
  compareLabel.value = `${currentName.value}:${versesReference(verses)}`
  compareLoading.value = true
  sheet.value = 'compare'
  // Versão atual primeiro
  const versions = [...db.versions].sort((a, b) => Number(b.abbrev === store.version) - Number(a.abbrev === store.version))
  compareRows.value = await Promise.all(versions.map(async info => {
    try {
      const data = await loadBook(info.abbrev, book.book_number)
      const list = (data.chapters.get(chapter) || []).filter(v => numbers.has(v.verse) && v.text !== '')
      return { version: info.abbrev, description: info.description, verses: list }
    } catch {
      return { version: info.abbrev, description: info.description, verses: [] }
    }
  }))
  compareLoading.value = false
}

/* ---------- Navegação ---------- */
const selectBook = book => {
  locator.value = ''
  navigateTo(bibleUrl(book))
}

const openChapter = chapter => navigateTo(bibleUrl(view.value.book, chapter))

/** Sobe um nível (versículos → capítulos → livros). Usa o "voltar" quando ele leva ao mesmo lugar */
const goUp = () => {
  const { book, chapter } = view.value
  if (!book) return
  const parent = chapter ? bibleUrl(book) : '/bible'
  if (window.history.state?.back === parent) router.back()
  else navigateTo(parent)
}

const bookIndex = computed(() => books.findIndex(b => b.book_number === view.value.book?.book_number))

const previousChapter = computed(() => {
  const { book, chapter } = view.value
  if (!book || !chapter) return null
  if (chapter > 1) return { book, chapter: chapter - 1, label: `${book.name} ${chapter - 1}` }
  const previous = books[bookIndex.value - 1]
  if (!previous) return null
  const last = chapterIndex.value.get(previous.book_number) || 1
  return { book: previous, chapter: last, label: `${previous.name} ${last}` }
})

function chapterAfter(bookNumber, chapter) {
  const index = books.findIndex(b => b.book_number === bookNumber)
  const book = books[index]
  if (!book || !chapter) return null
  if (chapter < (chapterIndex.value.get(bookNumber) || 0)) return { book, chapter: chapter + 1, label: `${book.name} ${chapter + 1}` }
  const next = books[index + 1]
  return next ? { book: next, chapter: 1, label: `${next.name} 1` } : null
}

const nextChapter = computed(() => chapterAfter(view.value.book?.book_number, view.value.chapter))

const goToChapter = (target, direction) => {
  if (!target) return
  transitionName.value = direction === 'prev' ? 'slide-prev' : 'slide-next'
  navigateTo(bibleUrl(target.book, target.chapter))
}

/* ---------- Arrastar para os lados troca de capítulo ---------- */
let touch = null

const onTouchStart = event => {
  if (!view.value.chapter || event.touches.length !== 1) return (touch = null)
  const { clientX, clientY } = event.touches[0]
  touch = { x: clientX, y: clientY, time: Date.now() }
}

const onTouchEnd = event => {
  if (!touch) return
  const { clientX, clientY } = event.changedTouches[0]
  const dx = clientX - touch.x
  const dy = clientY - touch.y
  const quick = Date.now() - touch.time < 700
  touch = null
  // Gesto claramente horizontal, para não confundir com a rolagem
  if (!quick || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return
  if (dx < 0) goToChapter(nextChapter.value, 'next')
  else goToChapter(previousChapter.value, 'prev')
}

/**
 * Sempre que o conteúdo muda (lista → capítulos → versículos) a rolagem volta
 * para o topo — ou vai até os versículos do endereço (busca, favoritos, links).
 */
function restoreScroll() {
  const el = scroller.value
  if (!el) return
  const first = linkedVerses.value[0]
  if (!first) {
    el.scrollTop = 0
    return
  }
  // Vindo de outra página (início, favoritos, busca), o versículo pode ainda não
  // estar na tela ou a página ainda estar entrando: tenta por alguns quadros
  // e confere no fim, para o versículo marcado sempre ficar à vista.
  const verse = first.verse
  let tries = 0
  const scrollToVerse = behavior => {
    const container = scroller.value
    const target = document.getElementById(`verse-${verse}`)
    if (!container || !target || !container.clientHeight) return false
    const top = target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
    container.scrollTo({ top: Math.max(top - 16, 0), behavior })
    return true
  }
  const attempt = () => {
    if (scrollToVerse('smooth')) {
      setTimeout(() => {
        const container = scroller.value
        const target = document.getElementById(`verse-${verse}`)
        if (!container || !target || linkedVerses.value[0]?.verse !== verse) return
        const box = container.getBoundingClientRect()
        const rect = target.getBoundingClientRect()
        if (rect.top < box.top || rect.top > box.bottom - 40) scrollToVerse('auto')
      }, 700)
    } else if (++tries < 60) {
      requestAnimationFrame(attempt)
    }
  }
  attempt()
}

/* ---------- Localizador ---------- */
const compact = text => normalizeForSearch(text).replace(/[\s.]/g, '')

const raw = text => text.toLowerCase().replace(/[\s.]/g, '')

const matchBooks = query => {
  const q = compact(query)
  if (!q) return []
  // Correspondência exata com acento tem prioridade ("Jo" → João, "Jó" → Jó)
  const exact = books
    .filter(b => compact(b.short_name) === q || compact(b.name) === q)
    .sort((a, b) => Number(raw(b.short_name) === raw(query)) - Number(raw(a.short_name) === raw(query)))
  const starts = books.filter(b => !exact.includes(b) && (compact(b.name).startsWith(q) || compact(b.short_name).startsWith(q)))
  const contains = books.filter(b => !exact.includes(b) && !starts.includes(b) && compact(b.name).includes(q))
  return [...exact, ...starts, ...contains]
}

// Apenas livros: a busca de versículos e textos fica em /search
const locatedBooks = computed(() => matchBooks(locator.value.trim()))

const openFirstResult = () => {
  if (locatedBooks.value.length) selectBook(locatedBooks.value[0])
}

/* ---------- Seleção ---------- */
const keyOf = v => `${v.book_number}:${v.chapter}:${v.verse}`
const selectedKeys = computed(() => new Set(selected.value.map(keyOf)))
const isSelected = verseItem => selectedKeys.value.has(keyOf(verseItem))

const toggleVerse = verseItem => {
  if (isSelected(verseItem)) selected.value = selected.value.filter(v => keyOf(v) !== keyOf(verseItem))
  else selected.value = [...selected.value, verseItem]
}

const selectAllVerses = () => {
  const all = chapterVerses.value.filter(v => v.text !== '')
  selected.value = selected.value.length === all.length ? [] : [...all]
}

const clearSelection = () => {
  selected.value = []
  // Tira os versículos do endereço, para não voltarem selecionados
  if (view.value.verses) router.replace(bibleUrl(view.value.book, view.value.chapter))
}

const sortedSelection = () => [...selected.value].sort((a, b) => a.verse - b.verse)

/** Texto limpo (sem nenhuma tag) dos versículos selecionados */
const selectionText = () => {
  const verses = sortedSelection()
  const text = verses.length === 1
    ? verseToPlain(verses[0].text)
    : verses.map(v => `${v.verse} ${verseToPlain(v.text)}`).join(' ')
  return { verses, text }
}

const copySelected = async () => {
  const { verses, text } = selectionText()
  const ok = await copy(`"${text}" (${currentName.value}:${versesReference(verses)} ${store.version})`)
  if (ok) clearSelection()
}

const selectionLabel = computed(() =>
  selected.value.length ? `${currentName.value}:${versesReference(sortedSelection())}` : ''
)

const { shareImage } = useVerseImage()

const shareSelectedImage = async format => {
  const { verses, text } = selectionText()
  sheet.value = null
  const font = db.fontsFamily.find(f => f.id === store.fontFamily) || db.fontsFamily[0]
  await shareImage({
    text,
    reference: `${currentName.value}:${versesReference(verses)} ${store.version}`,
    theme: store.appliedTheme,
    fontFamily: font.family,
    format,
    fileName: `${bookSlug(view.value.book)}-${view.value.chapter}-${versesReference(verses, '_')}-${format}.png`
  })
  clearSelection()
}

const shareSelected = async () => {
  sheet.value = null
  const { verses, text } = selectionText()
  const label = `${currentName.value}:${versesReference(verses)}`
  const url = window.location.origin + bibleUrl(view.value.book, view.value.chapter, versesReference(verses, ','))

  if (navigator.share) {
    try {
      await navigator.share({ title: label, text: `"${text}" (${label} ${store.version})`, url })
      clearSelection()
    } catch (error) {
      if (error?.name !== 'AbortError') console.error('Erro ao compartilhar:', error)
    }
  } else {
    // Sem Web Share API (ex.: desktop): copia o link
    if (await copy(url, 'Link copiado')) clearSelection()
  }
}

const favoriteSelected = () => {
  const wasFavorite = store.isFavorite(selected.value[0])
  store.toggleFavoriteVerse(selected.value)
  toast.success(wasFavorite ? 'Removido dos favoritos' : 'Adicionado aos favoritos')
  clearSelection()
}
</script>
