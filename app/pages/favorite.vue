<template>
  <AppPage :title="tab === 'marks' ? 'Marcações' : 'Favoritos'">
    <template #actions>
      <span v-if="list.length" class="text-sm font-normal opacity-75">{{ list.length }}</span>
    </template>

    <SearchField v-if="hasSaved" v-model="query" placeholder="Buscar texto, livro ou anotação" label="Buscar nos salvos" />
    <ChipBar :names="tabNames" :active="tabs.findIndex(option => option.id === tab)" label="Tipo" @select="tab = tabs[$event].id" />

    <div class="relative flex min-h-0 flex-1 flex-col overflow-y-auto pb-24">
      <Loading v-if="loading" />
      <div v-else-if="list.length" class="divider-y">
        <VerseItem
          v-for="item in list"
          :key="`${item.book_number}:${item.chapter}:${item.verse}`"
          :verse="item"
          :highlight="query.trim()"
        >
          <template v-if="item.mark?.color" #marker>
            <span class="size-3 shrink-0 rounded-full" :class="`mark-${item.mark.color}`" aria-hidden="true" />
          </template>
          <template #actions>
            <IconButton icon="copy" title="Copiar" @click.prevent="copyVerse(item)" />
            <IconButton v-if="tab === 'favorites'" icon="bookmark-slash" title="Remover dos favoritos" @click.prevent="store.toggleFavoriteVerse(item)" />
            <IconButton v-else icon="trash" title="Remover marcação" @click.prevent="removeMark(item)" />
          </template>
          <p v-if="item.mark?.note" class="mt-1 flex gap-2 rounded-lg bg-gray-200/60 p-2 text-sm whitespace-pre-line dark:bg-gray-700/60 old:bg-brown-200/60">
            <AppIcon name="chat" class="mt-0.5 size-4 shrink-0 opacity-70" />
            <span>{{ item.mark.note }}</span>
          </p>
        </VerseItem>
      </div>
      <p v-else-if="saved.length" class="p-4 text-center text-muted">
        Nada encontrado{{ tab === 'marks' ? ' nas marcações' : ' nos favoritos' }}
      </p>
      <EmptyState v-else-if="tab === 'marks'" icon="swatch" text="Nenhum versículo marcado">
        Selecione versículos na Bíblia e toque em "Marcar" para escolher uma cor ou escrever uma anotação.
      </EmptyState>
      <EmptyState v-else icon="bookmark" text="Nenhum versículo salvo" />
    </div>
  </AppPage>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { referenceName } = useBooks()
const { copy } = useCopy()
const toast = useToast()

const tabs = [
  { id: 'favorites', name: 'Favoritos' },
  { id: 'marks', name: 'Marcações' }
]
const tabNames = tabs.map(option => option.name)

// Abrir um versículo e voltar mantém a aba e a busca
const tab = useState('savedTab', () => 'favorites')
const query = useState('savedQuery', () => '')

onBeforeRouteLeave(to => {
  if (to.path.startsWith('/bible/')) return
  tab.value = 'favorites'
  query.value = ''
})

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

const hasSaved = computed(() => store.favoriteVerses.length + store.markedVerses.length > 0)

const saved = computed(() => {
  const refs = tab.value === 'marks' ? store.markedVerses : [...store.favoriteVerses].sort(byBibleOrder)
  return refs
    .map(ref => {
      const verse = verseOf(ref)
      return verse ? { ...verse, mark: store.markOf(verse) } : null
    })
    .filter(Boolean)
})

const list = computed(() =>
  saved.value.filter(item =>
    matchesSaved({
      reference: referenceName(item.book_number, item.chapter, item.verse),
      text: item.text,
      note: item.mark?.note
    }, query.value)
  )
)

const copyVerse = item =>
  copy(`"${verseToPlain(item.text)}" (${referenceName(item.book_number, item.chapter, item.verse)} ${store.version})`)

const removeMark = item => {
  store.setMarkColor(item, null)
  store.setMarkNote(item, '')
  toast.info('Marcação removida')
}
</script>
