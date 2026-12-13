<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1>Favoritos</h1>
      <span v-if="favorites.length" class="text-sm font-normal opacity-75">{{ favorites.length }}</span>
    </Header>
    <div class="relative flex min-h-0 flex-1 flex-col overflow-y-auto pb-24">
      <Loading v-if="loading" />
      <div v-else-if="favorites.length" class="divider-y">
        <div v-for="item in favorites" :key="`${item.book_number}:${item.chapter}:${item.verse}`" class="p-2">
          <div class="flex items-center justify-between">
            <span class="font-semibold select-none">{{ referenceName(item.book_number, item.chapter, item.verse) }}</span>
            <div class="flex items-center space-x-3">
              <button class="outline-hidden" title="Copiar" @click.prevent="copyVerse(item)">
                <AppIcon name="copy" class="size-5" />
              </button>
              <button class="outline-hidden" title="Remover dos favoritos" @click.prevent="store.toggleFavoriteVerse(item)">
                <AppIcon name="bookmark-slash" class="size-5" />
              </button>
            </div>
          </div>
          <button class="text-left select-none" @click.prevent="goToText(item)">
            <span v-html="verseToHtml(item.text)" />
          </button>
        </div>
      </div>
      <div v-else class="flex h-full items-center justify-center text-color">
        <div class="flex flex-col items-center space-y-4">
          <AppIcon name="bookmark" class="size-16" />
          <p class="select-none">Nenhum versículo salvo</p>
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

const loading = ref(true)
const data = shallowRef(null)

onMounted(async () => {
  try {
    // Só os livros que têm favoritos
    const bookNumbers = [...new Set(store.favoriteVerses.map(fav => fav.book_number))]
    const loaded = await Promise.all(bookNumbers.map(book => loadBook(store.version, book).catch(() => null)))
    data.value = new Map(bookNumbers.map((book, i) => [book, loaded[i]]))
  } finally {
    loading.value = false
  }
})

/** Favoritos na ordem bíblica */
const favorites = computed(() => {
  if (!data.value) return []
  return [...store.favoriteVerses]
    .sort((a, b) => a.book_number - b.book_number || a.chapter - b.chapter || a.verse - b.verse)
    .map(fav => data.value.get(fav.book_number)?.chapters.get(fav.chapter)?.find(v => v.verse === fav.verse))
    .filter(Boolean)
})

const copyVerse = item =>
  copy(`"${verseToPlain(item.text)}" (${referenceName(item.book_number, item.chapter, item.verse)} ${store.version})`)

const goToText = item => {
  navigateTo(bibleUrl(findBook(item.book_number), item.chapter, item.verse))
}
</script>
