<template>
  <AppPage title="Procurar">
    <SearchField v-model="query" placeholder="Buscar palavras ou frases" label="Procurar" autofocus />
    <ChipBar :names="scopeNames" :active="scopes.findIndex(option => option.id === scope)" label="Onde procurar" @select="scope = scopes[$event].id" />
    <div v-if="showResults" class="border-b border-gray-200 p-2 text-muted dark:border-gray-600 old:border-brown-200">
      {{ results.length }} {{ results.length === 1 ? 'resultado encontrado' : 'resultados encontrados' }}
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto pb-24">
      <EmptyState v-if="!term && !searching" icon="magnifying-glass" text="Busque por um texto" />
      <div v-else-if="tooShort" class="flex h-full items-center justify-center">
        <p class="j-tag">A pesquisa requer pelo menos {{ MIN_LENGTH }} caracteres</p>
      </div>
      <div v-else-if="searching" class="flex h-full items-center justify-center space-x-2">
        <div v-for="index in 3" :key="index" class="size-4 animate-pulse rounded-full bg-gray-300 dark:bg-gray-700 old:bg-brown-300" />
      </div>
      <template v-else-if="results.length">
        <div class="divider-y">
          <VerseItem
            v-for="item in visibleResults"
            :key="`${item.book_number}:${item.chapter}:${item.verse}`"
            :verse="item"
            :highlight="term"
          />
        </div>
        <button
          v-if="visibleResults.length < results.length"
          class="title m-2 w-[calc(100%-1rem)]"
          @click.prevent="limit += PAGE_SIZE"
        >Mostrar mais ({{ results.length - visibleResults.length }} restantes)</button>
      </template>
      <div v-else class="p-2 text-center text-muted">Nenhum texto foi encontrado</div>
    </div>
  </AppPage>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const MIN_LENGTH = 3
const PAGE_SIZE = 100

const store = useBibleStore()

const scopes = [
  { id: 'all', name: 'Todos' },
  { id: 'old', name: 'Antigo Testamento' },
  { id: 'new', name: 'Novo Testamento' }
]

const scopeNames = scopes.map(option => option.name)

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
</script>
