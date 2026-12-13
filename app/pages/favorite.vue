<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1>{{ tab === 'marks' ? 'Marcações' : 'Favoritos' }}</h1>
      <span v-if="list.length" class="text-sm font-normal opacity-75">{{ list.length }}</span>
    </Header>

    <div class="flex gap-2 border-b border-gray-200 p-2 text-sm dark:border-gray-600 old:border-brown-200" role="tablist">
      <button
        v-for="option in tabs"
        :key="option.id"
        class="chip"
        :class="{ 'chip-active': tab === option.id }"
        role="tab"
        :aria-selected="tab === option.id"
        @click.prevent="tab = option.id"
      >{{ option.name }}</button>
    </div>

    <div class="relative flex min-h-0 flex-1 flex-col overflow-y-auto pb-24">
      <Loading v-if="loading" />
      <div v-else-if="list.length" class="divider-y">
        <div v-for="item in list" :key="`${item.book_number}:${item.chapter}:${item.verse}`" class="p-2">
          <div class="flex items-center justify-between gap-2">
            <span class="flex min-w-0 items-center gap-2 font-semibold select-none">
              <span v-if="item.mark?.color" class="size-3 shrink-0 rounded-full" :class="`mark-${item.mark.color}`" aria-hidden="true" />
              <span class="truncate">{{ referenceName(item.book_number, item.chapter, item.verse) }}</span>
            </span>
            <div class="flex items-center gap-1">
              <button class="icon-btn" title="Copiar" aria-label="Copiar" @click.prevent="copyVerse(item)">
                <AppIcon name="copy" class="size-5" />
              </button>
              <button
                v-if="tab === 'favorites'"
                class="icon-btn"
                title="Remover dos favoritos"
                aria-label="Remover dos favoritos"
                @click.prevent="store.toggleFavoriteVerse(item)"
              >
                <AppIcon name="bookmark-slash" class="size-5" />
              </button>
              <button
                v-else
                class="icon-btn"
                title="Remover marcação"
                aria-label="Remover marcação"
                @click.prevent="removeMark(item)"
              >
                <AppIcon name="trash" class="size-5" />
              </button>
            </div>
          </div>
          <button class="w-full text-left select-none" @click.prevent="goToText(item)">
            <span v-html="verseToHtml(item.text)" />
          </button>
          <p v-if="item.mark?.note" class="mt-1 flex gap-2 rounded-lg bg-gray-200/60 p-2 text-sm whitespace-pre-line dark:bg-gray-700/60 old:bg-brown-200/60">
            <AppIcon name="chat" class="mt-0.5 size-4 shrink-0 opacity-70" />
            <span>{{ item.mark.note }}</span>
          </p>
        </div>
      </div>
      <div v-else class="flex h-full items-center justify-center text-color">
        <div class="flex flex-col items-center space-y-4 px-6 text-center">
          <AppIcon :name="tab === 'marks' ? 'swatch' : 'bookmark'" class="size-16" />
          <p class="select-none">{{ tab === 'marks' ? 'Nenhum versículo marcado' : 'Nenhum versículo salvo' }}</p>
          <p v-if="tab === 'marks'" class="text-sm text-muted select-none">
            Selecione versículos na Bíblia e toque em "Marcar" para escolher uma cor ou escrever uma anotação.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { findBook, referenceName } = useBooks()
const { copy } = useCopy()
const toast = useToast()

const tabs = [
  { id: 'favorites', name: 'Favoritos' },
  { id: 'marks', name: 'Marcações' }
]
const tab = ref('favorites')

const loading = ref(true)
const data = shallowRef(new Map())

const byBibleOrder = (a, b) => a.book_number - b.book_number || a.chapter - b.chapter || a.verse - b.verse

/** Baixa só os livros que têm favoritos ou marcações */
const loadNeededBooks = async () => {
  const needed = [...new Set([...store.favoriteVerses, ...store.markedVerses].map(v => v.book_number))]
    .filter(book => !data.value.has(book))
  if (!needed.length) return
  const loaded = await Promise.all(needed.map(book => loadBook(store.version, book).catch(() => null)))
  data.value = new Map([...data.value, ...needed.map((book, i) => [book, loaded[i]])])
}

onMounted(async () => {
  try {
    await loadNeededBooks()
  } finally {
    loading.value = false
  }
})

const verseOf = ref => data.value.get(ref.book_number)?.chapters.get(ref.chapter)?.find(v => v.verse === ref.verse)

const list = computed(() => {
  const refs = tab.value === 'marks' ? store.markedVerses : [...store.favoriteVerses].sort(byBibleOrder)
  return refs
    .map(ref => {
      const verse = verseOf(ref)
      return verse ? { ...verse, mark: store.markOf(verse) } : null
    })
    .filter(Boolean)
})

const copyVerse = item =>
  copy(`"${verseToPlain(item.text)}" (${referenceName(item.book_number, item.chapter, item.verse)} ${store.version})`)

const removeMark = item => {
  store.setMarkColor(item, null)
  store.setMarkNote(item, '')
  toast.info('Marcação removida')
}

const goToText = item => {
  navigateTo(bibleUrl(findBook(item.book_number), item.chapter, item.verse))
}
</script>
