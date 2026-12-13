<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between gap-2">
      <button
        class="flex min-w-0 items-center space-x-2 outline-hidden"
        :class="store.book ? 'cursor-pointer' : 'cursor-default'"
        @click.prevent="goBack"
      >
        <AppIcon v-if="store.book" name="arrow-long-left" class="size-5" />
        <h1 class="truncate">{{ currentName }}</h1>
      </button>
      <Transition name="fade" mode="out-in">
        <div v-if="store.book && store.chapter && selected.length" class="flex items-center space-x-3">
          <button class="outline-hidden" title="Selecionar todos" @click.prevent="selectAllVerses">
            <AppIcon name="select-all" class="size-5" />
          </button>
          <button class="outline-hidden" title="Copiar" @click.prevent="copySelected">
            <AppIcon name="copy" class="size-5" />
          </button>
          <button class="outline-hidden" title="Favoritar" @click.prevent="favoriteSelected">
            <AppIcon :name="store.isFavorite(selected[0]) ? 'bookmark-slash' : 'bookmark'" class="size-5" />
          </button>
          <button class="outline-hidden" title="Compartilhar" @click.prevent="shareSelected">
            <AppIcon name="share" class="size-5" />
          </button>
          <button class="outline-hidden" title="Cancelar" @click.prevent="clearSelection">
            <AppIcon name="x-mark" class="size-5" />
          </button>
        </div>
        <span v-else-if="store.book && !store.chapter" class="text-sm font-normal whitespace-nowrap opacity-75">
          {{ chapterCount }} capítulos
        </span>
        <button
          v-else-if="!store.book"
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
    <div v-if="!store.book" class="relative text-color">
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

    <div ref="scroller" class="relative min-h-0 flex-1 overflow-y-auto">
      <Loading v-if="loading" />
      <Transition v-else name="fade" mode="out-in" @enter="restoreScroll">
        <div :key="viewKey" class="min-h-full">
          <!-- Lista de livros -->
          <template v-if="!store.book">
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
          <div v-else-if="!store.chapter" class="grid grid-cols-5 gap-1.5 p-2 sm:grid-cols-8">
            <button
              v-for="chapter in chapterCount"
              :key="chapter"
              class="btn-tile"
              @click.prevent="store.setChapter(chapter)"
            >{{ chapter }}</button>
          </div>

          <!-- Versículos -->
          <div v-else class="flex min-h-full flex-col">
            <div class="mb-auto flex flex-col">
              <div v-for="verseItem in chapterVerses" :key="verseItem.verse" class="flex flex-col">
                <template v-for="(story, i) in storiesFor(verseItem)" :key="i">
                  <span v-if="story.title" class="text-color-title mt-5 px-2 text-center font-bold select-none">
                    {{ story.title }}
                  </span>
                  <span v-if="story.refs.length" class="cross-ref px-2">({{ story.refs.join('; ') }})</span>
                </template>
                <button
                  v-show="verseItem.text !== ''"
                  :id="`verse-${verseItem.verse}`"
                  class="px-2 text-left outline-hidden transition duration-100 select-none"
                  :class="{
                    'selected-verse': isSelected(verseItem),
                    'favorited-verse': store.isFavorite(verseItem)
                  }"
                  @click.prevent="toggleVerse(verseItem)"
                >
                  <span class="superscript">{{ verseItem.verse }}</span>
                  {{ ' ' }}<span v-html="verseToHtml(verseItem.text)" />
                </button>
              </div>
              <p class="mt-5 mb-2 px-2 text-center text-muted select-none">{{ copyright(store.version) }}</p>
            </div>
            <!-- Anterior/próximo: atravessa livros; desabilita só em Gênesis 1 e Apocalipse 22 -->
            <div class="pointer-events-none sticky bottom-3 flex w-full items-center justify-between px-3 pt-2">
              <button
                class="btn-prev-next pointer-events-auto"
                :disabled="!previousChapter"
                :title="previousChapter?.label"
                :aria-label="previousChapter ? `Capítulo anterior: ${previousChapter.label}` : 'Não há capítulo anterior'"
                @click.prevent="goToChapter(previousChapter)"
              ><AppIcon name="chevron-left" class="size-5" /></button>
              <button
                class="btn-prev-next pointer-events-auto"
                :disabled="!nextChapter"
                :title="nextChapter?.label"
                :aria-label="nextChapter ? `Próximo capítulo: ${nextChapter.label}` : 'Não há próximo capítulo'"
                @click.prevent="goToChapter(nextChapter)"
              ><AppIcon name="chevron-right" class="size-5" /></button>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { books, findBook, copyright } = useBooks()
const { copy } = useCopy()
const toast = useToast()

const loading = ref(true)
const data = shallowRef(null)
const selected = ref([])
const locator = ref('')
const scroller = ref(null)

const isGrid = computed(() => store.booksLayout === 'grid')

const testaments = [
  { name: 'Antigo Testamento', books: books.filter(b => b.book_number <= 460) },
  { name: 'Novo Testamento', books: books.filter(b => b.book_number > 460) }
]

/* ---------- Carregamento ---------- */
const load = async () => {
  loading.value = true
  try {
    data.value = await loadVersion(store.version)
  } catch (error) {
    console.error(error)
    toast.error('Não foi possível carregar a versão')
  } finally {
    loading.value = false
  }
  // Se veio de busca/favoritos/versículo do dia, já seleciona os versículos
  if (store.searchVerse.length) selected.value = [...store.searchVerse]
  nextTick(restoreScroll)
}

onMounted(load)
watch(() => store.version, load)

/* ---------- Dados derivados ---------- */
const chapterCount = computed(() => (store.book && data.value?.chapterCount.get(store.book.book_number)) || 0)

const chapterVerses = computed(() => {
  if (!data.value || !store.book || !store.chapter) return []
  return data.value.chapters.get(`${store.book.book_number}:${store.chapter}`) || []
})

const storiesFor = verseItem => {
  const titles = data.value?.storiesByVerse.get(`${verseItem.book_number}:${verseItem.chapter}:${verseItem.verse}`)
  return titles ? titles.map(title => parseStoryTitle(title, books)).filter(s => s.title || s.refs.length) : []
}

const currentName = computed(() => {
  if (store.book && store.chapter) return `${store.book.name} ${store.chapter}`
  if (store.book) return store.book.name
  return 'Bíblia Sagrada'
})

const viewKey = computed(() => `${store.book?.book_number ?? 'books'}-${store.chapter ?? 'chapters'}`)

/* ---------- Navegação ---------- */
const selectBook = book => {
  locator.value = ''
  store.setSearchVerse([])
  store.setBook(book)
}

const goBack = () => {
  store.setSearchVerse([])
  if (store.book && store.chapter) store.setChapter(null)
  else if (store.book) store.setBook(null)
}

const bookIndex = computed(() => books.findIndex(b => b.book_number === store.book?.book_number))

const previousChapter = computed(() => {
  if (!store.book || !store.chapter) return null
  if (store.chapter > 1) return { book: store.book, chapter: store.chapter - 1, label: `${store.book.name} ${store.chapter - 1}` }
  const book = books[bookIndex.value - 1]
  if (!book) return null
  const last = data.value?.chapterCount.get(book.book_number) || 1
  return { book, chapter: last, label: `${book.name} ${last}` }
})

const nextChapter = computed(() => {
  if (!store.book || !store.chapter) return null
  if (store.chapter < chapterCount.value) return { book: store.book, chapter: store.chapter + 1, label: `${store.book.name} ${store.chapter + 1}` }
  const book = books[bookIndex.value + 1]
  return book ? { book, chapter: 1, label: `${book.name} 1` } : null
})

const goToChapter = target => {
  if (!target) return
  store.setSearchVerse([])
  if (target.book.book_number !== store.book.book_number) store.setBook(target.book)
  store.setChapter(target.chapter)
}

// Ao trocar de livro/capítulo: limpa a seleção (exceto quando veio de uma busca)
watch(viewKey, () => {
  selected.value = store.searchVerse.length ? [...store.searchVerse] : []
})

/**
 * Sempre que o conteúdo muda (lista → capítulos → versículos) a rolagem volta
 * para o topo. Antes ela era mantida, por isso livros com muitos capítulos
 * (ex.: Salmos) abriam no meio da grade.
 */
function restoreScroll() {
  const el = scroller.value
  if (!el) return
  const first = store.searchVerse[0]
  const target = store.chapter && first?.book_number === store.book?.book_number && first?.chapter === store.chapter
    ? document.getElementById(`verse-${store.searchVerse[0].verse}`)
    : null
  if (target) {
    el.scrollTo({ top: Math.max(target.offsetTop - 8, 0), behavior: 'smooth' })
  } else {
    el.scrollTop = 0
  }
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
  store.setSearchVerse([])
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

const shareSelected = async () => {
  const { verses, text } = selectionText()
  const reference = versesReference(verses, ',')
  const label = `${currentName.value}:${versesReference(verses)}`
  const url = `${window.location.origin}/shared?book=${store.book.book_number}&chapter=${store.chapter}&verse=${reference}`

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

// Mantém o livro salvo coerente com a lista oficial (ex.: nomes atualizados)
if (store.book && !findBook(store.book.book_number)) store.setBook(null)
</script>
