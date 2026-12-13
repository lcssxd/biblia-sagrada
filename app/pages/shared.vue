<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1>Compartilhado</h1>
      <button v-if="verses.length" class="outline-hidden" title="Copiar" @click.prevent="copyVerses">
        <AppIcon name="copy" class="size-5" />
      </button>
    </Header>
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
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const route = useRoute()
const { findBook } = useBooks()
const { copy } = useCopy()

const loading = ref(true)
const data = shallowRef(null)

const book = computed(() => findBook(route.query.book))
const chapter = computed(() => Number(route.query.chapter))

/** "1-3,5" → [1, 2, 3, 5] */
const verseNumbers = computed(() => {
  const raw = String(route.query.verse || '')
  const numbers = new Set()
  for (const part of raw.split(',').map(p => p.trim()).filter(Boolean)) {
    const [start, end] = part.split('-').map(Number)
    if (!start) continue
    for (let n = start; n <= (end && end >= start ? Math.min(end, start + 200) : start); n++) numbers.add(n)
  }
  return numbers
})

const verses = computed(() => {
  if (!data.value || !book.value || !chapter.value) return []
  return (data.value.chapters.get(`${book.value.book_number}:${chapter.value}`) || []).filter(v => verseNumbers.value.has(v.verse))
})

const reference = computed(() => (book.value ? `${book.value.name} ${chapter.value}:${versesReference(verses.value)}` : ''))

onMounted(async () => {
  try {
    data.value = await loadVersion(store.version)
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
  store.openVerse(book.value, item)
  navigateTo('/bible')
}
</script>
