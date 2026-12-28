<template>
  <BottomSheet :open="Boolean(passage)" :title="title" @close="emit('close')">
    <p v-if="loading" class="py-6 text-center text-muted">Carregando…</p>
    <PassageText v-else-if="verses.length" :verses="verses" />
    <p v-else class="py-6 text-center text-muted">
      {{ failed ? 'Não foi possível carregar. Verifique a internet e tente de novo.' : 'Passagem não encontrada nesta versão.' }}
    </p>
    <template v-if="hasChapter" #footer>
      <button class="option-btn justify-center" @click.prevent="readChapter">
        <AppIcon name="book-open" class="size-5" />
        <span>Ler capítulo completo</span>
      </button>
    </template>
  </BottomSheet>
</template>

<script setup>
/** Mostra uma passagem citada sem sair da página; o botão abre o capítulo na Bíblia */
import { useBibleStore } from '~/stores/bible'

const props = defineProps({
  /** { book, chapter, verses: "16-18,20" }, como em parseRefs; null fecha */
  passage: { type: Object, default: null }
})
const emit = defineEmits(['close'])

const store = useBibleStore()
const { referenceName } = useBooks()

const title = ref('')
const verses = shallowRef([])
const loading = ref(false)
const failed = ref(false)
const hasChapter = ref(true)

watch(() => props.passage, async passage => {
  // Ao fechar, o conteúdo fica até a animação terminar
  if (!passage) return
  const { book, chapter } = passage
  title.value = `${referenceName(book.book_number, chapter, passage.verses.replace(/,/g, ', '))} ${store.version}`
  verses.value = []
  failed.value = false
  hasChapter.value = true
  loading.value = true
  try {
    const list = await loadChapter(store.version, book.book_number, chapter)
    if (props.passage !== passage) return
    verses.value = pickVerses(list, passage.verses)
    hasChapter.value = list.length > 0
  } catch {
    if (props.passage === passage) failed.value = true
  } finally {
    if (props.passage === passage) loading.value = false
  }
})

const readChapter = () => {
  const { book, chapter, verses: numbers } = props.passage
  emit('close')
  navigateTo(bibleUrl(book, chapter, numbers))
}
</script>
