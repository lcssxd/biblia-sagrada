<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header>
      <h1>Procurar</h1>
    </Header>
    <div class="relative text-color">
      <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <AppIcon name="magnifying-glass" class="size-5" />
      </span>
      <input
        v-model="query"
        type="search"
        class="input-field"
        placeholder="Buscar palavras ou frases"
        aria-label="Procurar"
        autocomplete="off"
        autofocus
      >
    </div>
    <div class="flex gap-2 border-b border-gray-200 p-2 text-sm dark:border-gray-600 old:border-brown-200">
      <button
        v-for="option in scopes"
        :key="option.id"
        class="rounded-full border px-3 py-0.5 outline-hidden select-none"
        :class="scope === option.id
          ? 'border-gray-700 bg-gray-700 text-gray-50 dark:border-gray-50 dark:bg-gray-50 dark:text-gray-800 old:border-brown-700 old:bg-brown-700 old:text-brown-50'
          : 'border-gray-300 dark:border-gray-600 old:border-brown-300'"
        @click.prevent="scope = option.id"
      >{{ option.name }}</button>
    </div>
    <div v-if="showResults" class="border-b border-gray-200 p-2 text-muted dark:border-gray-600 old:border-brown-200">
      {{ results.length }} {{ results.length === 1 ? 'resultado encontrado' : 'resultados encontrados' }}
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto pb-24">
      <div v-if="!term && !searching" class="flex h-full flex-col items-center justify-center space-y-4 text-color">
        <AppIcon name="magnifying-glass" class="size-16" />
        <p class="select-none">Busque por um texto</p>
      </div>
      <div v-else-if="tooShort" class="flex h-full items-center justify-center">
        <p class="j-tag">A pesquisa requer pelo menos {{ MIN_LENGTH }} caracteres</p>
      </div>
      <div v-else-if="searching" class="flex h-full items-center justify-center space-x-2">
        <div v-for="index in 3" :key="index" class="size-4 animate-pulse rounded-full bg-gray-300 dark:bg-gray-700 old:bg-brown-300" />
      </div>
      <template v-else-if="results.length">
        <div class="divider-y">
          <button
            v-for="item in visibleResults"
            :key="`${item.book_number}:${item.chapter}:${item.verse}`"
            class="p-2 text-left outline-hidden select-none"
            @click.prevent="goToText(item)"
          >
            <span class="font-semibold">{{ referenceName(item.book_number, item.chapter, item.verse) }}</span>
            <p v-html="verseToHtml(item.text, term)" />
          </button>
        </div>
        <button
          v-if="visibleResults.length < results.length"
          class="title m-2 w-[calc(100%-1rem)]"
          @click.prevent="limit += PAGE_SIZE"
        >Mostrar mais ({{ results.length - visibleResults.length }} restantes)</button>
      </template>
      <div v-else class="p-2 text-center text-muted">Nenhum texto foi encontrado</div>
    </div>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const MIN_LENGTH = 3
const PAGE_SIZE = 100

const store = useBibleStore()
const { findBook, referenceName } = useBooks()

const scopes = [
  { id: 'all', name: 'Todos' },
  { id: 'old', name: 'Antigo Testamento' },
  { id: 'new', name: 'Novo Testamento' }
]

const query = ref('')
const term = ref('')
const scope = ref('all')
const searching = ref(false)
const results = shallowRef([])
const limit = ref(PAGE_SIZE)
let index = null
let indexVersion = null
let timer = null

const tooShort = computed(() => term.value.length > 0 && term.value.length < MIN_LENGTH)
const showResults = computed(() => !searching.value && !tooShort.value && term.value && results.value.length > 0)
const visibleResults = computed(() => results.value.slice(0, limit.value))

/** Índice de texto puro e sem acentos (para encontrar "SENHOR" na ACF, por ex.) */
const buildIndex = async () => {
  if (index && indexVersion === store.version) return index
  const verses = await loadAllVerses(store.version)
  indexVersion = store.version
  index = verses.map(verse => ({ verse, plain: normalizeForSearch(verseToPlain(verse.text)) }))
  return index
}

const runSearch = async () => {
  const needle = normalizeForSearch(term.value)
  if (needle.length < MIN_LENGTH) {
    results.value = []
    searching.value = false
    return
  }
  const entries = await buildIndex()
  results.value = entries
    .filter(({ verse, plain }) => {
      if (scope.value === 'old' && verse.book_number > 460) return false
      if (scope.value === 'new' && verse.book_number <= 460) return false
      return plain.includes(needle)
    })
    .map(entry => entry.verse)
  limit.value = PAGE_SIZE
  searching.value = false
}

watch(query, value => {
  clearTimeout(timer)
  const trimmed = value.trim()
  if (!trimmed) {
    term.value = ''
    results.value = []
    searching.value = false
    return
  }
  searching.value = trimmed.length >= MIN_LENGTH
  timer = setTimeout(() => {
    term.value = trimmed
    runSearch()
  }, 400)
})

watch(scope, () => {
  if (term.value) runSearch()
})

onMounted(buildIndex)
onBeforeUnmount(() => clearTimeout(timer))

const goToText = verseItem => {
  navigateTo(bibleUrl(findBook(verseItem.book_number), verseItem.chapter, verseItem.verse))
}
</script>
