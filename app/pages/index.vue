<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1>Versículo do Dia</h1>
      <div v-if="verses.length" class="flex items-center gap-1">
        <button class="icon-btn" aria-label="Compartilhar como imagem" title="Compartilhar como imagem" @click.prevent="imageSheet = true">
          <AppIcon name="photo" class="size-5" />
        </button>
        <button class="icon-btn" aria-label="Copiar" title="Copiar" @click.prevent="copyVerse">
          <AppIcon name="copy" class="size-5" />
        </button>
      </div>
    </Header>
    <div class="relative min-h-0 flex-1">
      <Loading v-if="loading" />
      <div v-else class="flex h-full items-center justify-center">
        <div
          v-if="verses.length"
          class="flex size-full min-h-0 flex-col text-gray-700 dark:text-gray-100 old:text-brown-700"
        >
          <!-- Data e referência ficam fixas; apenas o texto rola -->
          <div class="shrink-0 space-y-1 px-6 pt-4 pb-2">
            <span class="block text-sm text-muted select-none">{{ todayLabel }}</span>
            <span class="block font-semibold select-none">{{ reference }} {{ store.version }}</span>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
            <button class="text-left select-none" @click.prevent="goToText">
              <span class="leading-10 tracking-wide">
                <template v-for="item in verses" :key="item.verse">
                  <span v-if="verses.length > 1" class="superscript">{{ item.verse }}</span>
                  <span v-html="verseToHtml(item.text)" />{{ ' ' }}
                </template>
              </span>
            </button>
          </div>
          <!-- Continuar de onde parou -->
          <div v-if="lastRead" class="shrink-0 px-4 pt-2 pb-4">
            <NuxtLink :to="lastRead.url" class="continue-card">
              <span class="min-w-0">
                <span class="block text-sm text-muted">Continuar lendo</span>
                <span class="block truncate font-semibold">{{ lastRead.label }}</span>
              </span>
              <AppIcon name="arrow-right" class="size-5 shrink-0" />
            </NuxtLink>
          </div>
        </div>
        <p v-else class="text-color select-none">Nenhum versículo encontrado</p>
      </div>
    </div>

    <BottomSheet :open="imageSheet" title="Compartilhar como imagem" @close="imageSheet = false">
      <ImageFormatOptions @select="shareAsImage" />
    </BottomSheet>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'
import dailyVerses from '~/assets/json/verse-of-the-day.json'

const store = useBibleStore()
const { findBook, referenceName, db } = useBooks()
const { copy } = useCopy()

const loading = ref(true)
const verses = ref([])

const today = new Date()
const todayKey = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-')

const dateText = today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const todayLabel = dateText.charAt(0).toUpperCase() + dateText.slice(1)

/**
 * Versículo do dia: lista selecionada por data (inclui datas especiais como
 * Natal, Páscoa e Ano Novo). Fora do período da lista, repete o ciclo
 * pelo dia do ano para nunca ficar sem versículo.
 */
const dailyRef = computed(() => {
  if (dailyVerses[todayKey]) return dailyVerses[todayKey]
  const list = Object.values(dailyVerses)
  const start = new Date(today.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((today - start) / 86400000)
  return list[dayOfYear % list.length]
})

const reference = computed(() => {
  const ref = dailyRef.value
  const verse = ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse
  return referenceName(ref.book_number, ref.chapter, verse)
})

onMounted(async () => {
  try {
    const ref = dailyRef.value
    const end = ref.verse_end || ref.verse
    verses.value = (await loadChapter(store.version, ref.book_number, ref.chapter)).filter(
      v => v.verse >= ref.verse && v.verse <= end
    )
  } finally {
    loading.value = false
  }
})

/** Última passagem lida (o botão leva direto a ela) */
const lastRead = computed(() => {
  const book = findBook(store.book?.book_number)
  if (!book || !store.chapter) return null
  return { url: bibleUrl(book, store.chapter), label: `${book.name} ${store.chapter}` }
})

const { shareImage } = useVerseImage()
const fontFamily = computed(() => (db.fontsFamily.find(f => f.id === store.fontFamily) || db.fontsFamily[0]).family)

const imageSheet = ref(false)

const shareAsImage = format => {
  imageSheet.value = false
  return shareImage({
    text: verses.value.map(v => verseToPlain(v.text)).join(' '),
    reference: `${reference.value} ${store.version}`,
    theme: store.appliedTheme,
    fontFamily: fontFamily.value,
    format,
    fileName: `versiculo-do-dia-${format}.png`
  })
}

const copyVerse = () => {
  const text = verses.value.map(v => verseToPlain(v.text)).join(' ')
  copy(`"${text}" (${reference.value} ${store.version})`)
}

const goToText = () => {
  const ref = dailyRef.value
  navigateTo(bibleUrl(findBook(ref.book_number), ref.chapter, ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse))
}
</script>
