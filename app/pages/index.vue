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
          <div class="shrink-0 space-y-2 px-4 pt-2 pb-4">
            <!-- Sequência de dias lendo o versículo do dia -->
            <div class="streak-card" role="group" aria-label="Sequência de leitura">
              <div class="flex items-center gap-3">
                <AppIcon name="fire" class="size-7 shrink-0" :class="store.readToday ? 'text-orange-500' : 'text-muted'" />
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold">{{ streakLabel }}</span>
                  <span class="block truncate text-sm text-muted">
                    {{ store.readToday ? 'Leitura de hoje feita' : 'Leia hoje para continuar' }}<template v-if="store.bestStreak > 1"> · Recorde: {{ store.bestStreak }}</template>
                  </span>
                </span>
              </div>
              <ol class="mt-3 flex justify-between" aria-label="Últimos 7 dias">
                <li
                  v-for="day in week"
                  :key="day.key"
                  class="streak-day"
                  :class="{ 'streak-day-read': day.read, 'streak-day-today': day.today && !day.read }"
                  :aria-label="`${day.today ? 'Hoje' : day.name}: ${day.read ? 'lido' : 'não lido'}`"
                >{{ day.letter }}</li>
              </ol>
            </div>
            <!-- Continuar de onde parou -->
            <NuxtLink
              v-if="lastRead" :to="lastRead.url" class="continue-card">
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

const store = useBibleStore()
const { findBook, referenceName, db } = useBooks()
const { copy } = useCopy()
const toast = useToast()

const loading = ref(true)
const verses = ref([])

const today = new Date()

const dateText = today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const todayLabel = dateText.charAt(0).toUpperCase() + dateText.slice(1)

const dailyRef = computed(() => dailyVerseRef(today))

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
  // Conta a leitura depois de alguns segundos com o versículo na tela
  if (verses.value.length) readTimer = setTimeout(markRead, 3000)
})

let readTimer = null
onBeforeUnmount(() => clearTimeout(readTimer))

const markRead = () => {
  if (document.visibilityState !== 'visible') {
    readTimer = setTimeout(markRead, 3000)
    return
  }
  if (!store.markReadToday()) return
  const days = store.streak
  toast.success(days > 1 ? `Leitura registrada · ${days} dias seguidos` : 'Leitura de hoje registrada')
}

const streakLabel = computed(() => {
  const days = store.streak
  if (!days) return 'Comece sua sequência'
  return days === 1 ? '1 dia seguido' : `${days} dias seguidos`
})

/** Últimos 7 dias, terminando hoje */
const week = computed(() => {
  const todayDay = dayKey()
  const read = new Set(store.readingDays)
  const names = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  return lastDays(7, todayDay).map(key => {
    const [year, month, day] = key.split('-').map(Number)
    const name = names[new Date(year, month - 1, day).getDay()]
    return { key, name, letter: name[0].toUpperCase(), read: read.has(key), today: key === todayDay }
  })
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
