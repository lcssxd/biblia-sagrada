<template>
  <AppPage title="Compartilhado">
    <template #actions>
      <IconButton v-if="verses.length" icon="copy" title="Copiar" @click.prevent="copyVerses" />
    </template>
    <div class="relative min-h-0 flex-1">
      <Loading v-if="loading" />
      <div v-else class="flex h-full items-center justify-center">
        <div
          v-if="verses.length"
          class="flex size-full flex-col space-y-2 px-6 pt-2 pb-14 text-gray-700 dark:text-gray-100 old:text-brown-700"
        >
          <span class="font-semibold select-none">{{ reference }} {{ store.version }}</span>
          <div class="overflow-y-auto">
            <div v-for="item in verses" :key="item.verse">
              <button class="text-left select-none" @click.prevent="goToText(item)">
                <span class="superscript">{{ item.verse }}</span>{{ ' ' }}<span v-html="verseToHtml(item.text)" />
              </button>
            </div>
          </div>
        </div>
        <p v-else class="text-color select-none">Nenhum versículo encontrado</p>
      </div>
    </div>
  </AppPage>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const route = useRoute()
const { findBook } = useBooks()
const { copy } = useCopy()

const loading = ref(true)
const chapterVerses = shallowRef([])

const book = computed(() => findBook(route.query.book))
const chapter = computed(() => Number(route.query.chapter))

/** Links antigos (/shared?book=…&chapter=…&verse=1-3,5) continuam funcionando */
const verseNumbers = computed(() => parseVerseList(route.query.verse))

const verses = computed(() => chapterVerses.value.filter(v => verseNumbers.value.has(v.verse)))

const reference = computed(() => (book.value ? `${book.value.name} ${chapter.value}:${versesReference(verses.value)}` : ''))

onMounted(async () => {
  try {
    if (book.value && chapter.value) chapterVerses.value = await loadChapter(store.version, book.value.book_number, chapter.value)
  } finally {
    loading.value = false
  }
})

const copyVerses = () => {
  const text = verses.value.length === 1
    ? verseToPlain(verses.value[0].text)
    : verses.value.map(v => `${v.verse} ${verseToPlain(v.text)}`).join(' ')
  copy(`"${text}" (${reference.value} ${store.version})`)
}

const goToText = item => {
  navigateTo(bibleUrl(book.value, chapter.value, item.verse))
}
</script>
