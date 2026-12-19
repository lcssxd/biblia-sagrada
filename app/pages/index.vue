<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1>Versículo do Dia</h1>
      <div class="flex items-center gap-1">
        <!-- Dias seguidos: toque para ver a semana -->
        <button
          class="streak-btn"
          :class="{ 'streak-btn-on': store.readToday }"
          :aria-label="`${streakText}. Ver sequência de leitura`"
          :title="streakText"
          @click.prevent="streakSheet = true"
        >
          <AppIcon name="bolt" class="size-5" />
          <span class="tabular-nums">{{ store.streak }}</span>
        </button>
        <template v-if="verses.length">
          <button class="icon-btn" aria-label="Compartilhar como imagem" title="Compartilhar como imagem" @click.prevent="imageSheet = true">
            <AppIcon name="photo" class="size-5" />
          </button>
          <button class="icon-btn" aria-label="Copiar" title="Copiar" @click.prevent="copyVerse">
            <AppIcon name="copy" class="size-5" />
          </button>
        </template>
      </div>
    </Header>
    <div class="relative min-h-0 flex-1">
      <Loading v-if="loading" />
      <div v-else class="flex size-full min-h-0 flex-col text-gray-700 dark:text-gray-100 old:text-brown-700">
        <!-- Data (com navegação entre os dias) e referência ficam fixas; apenas o texto rola -->
        <div class="shrink-0 space-y-1 px-6 pt-3 pb-2">
          <div class="-ml-2 flex items-center gap-1 select-none">
            <button
              class="day-nav-btn"
              :disabled="!canGoBack"
              aria-label="Versículo do dia anterior"
              title="Dia anterior"
              @click.prevent="changeDay(-1)"
            ><AppIcon name="chevron-left" class="size-4" /></button>
            <span class="min-w-0 truncate text-sm text-muted" aria-live="polite">{{ dayLabel }}</span>
            <button
              class="day-nav-btn"
              :disabled="isToday"
              aria-label="Versículo do dia seguinte"
              title="Dia seguinte"
              @click.prevent="changeDay(1)"
            ><AppIcon name="chevron-right" class="size-4" /></button>
            <button v-if="!isToday" class="day-today-btn" @click.prevent="day = todayKey">Hoje</button>
          </div>
          <span v-if="verses.length" class="block font-semibold select-none">{{ reference }} {{ store.version }}</span>
        </div>
        <div v-if="verses.length" class="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
          <button class="text-left select-none" @click.prevent="goToText">
            <span class="leading-10 tracking-wide">
              <template v-for="item in verses" :key="item.verse">
                <span v-if="verses.length > 1" class="superscript">{{ item.verse }}</span>
                <span v-html="verseToHtml(item.text)" />{{ ' ' }}
              </template>
            </span>
          </button>
        </div>
        <p v-else class="flex-1 px-6 pt-4 text-color select-none">Nenhum versículo encontrado</p>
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
    </div>

    <BottomSheet :open="imageSheet" title="Compartilhar como imagem" @close="imageSheet = false">
      <ImageFormatOptions @select="shareAsImage" />
    </BottomSheet>

    <!-- Constância: dias seguidos lendo o versículo do dia -->
    <BottomSheet :open="streakSheet" title="Constância" @close="streakSheet = false">
      <p class="mx-auto max-w-xs pt-2 text-center text-xl leading-snug font-semibold text-balance">
        Ler um pouco todos os dias ajuda a criar o hábito da Palavra.
      </p>

      <!-- Dias seguidos e recorde -->
      <div class="mt-6 flex flex-col items-center">
        <span class="flex items-center gap-1.5" :class="store.readToday ? 'streak-number-on' : ''">
          <AppIcon name="bolt" class="size-9" />
          <strong class="text-5xl leading-none tabular-nums">{{ store.streak }}</strong>
        </span>
        <span class="mt-2 text-muted">{{ store.streak === 1 ? 'Dia seguido' : 'Dias seguidos' }}</span>
        <span class="mt-3 flex items-center gap-1">
          <AppIcon name="bolt" class="size-4" />
          <strong class="text-lg tabular-nums">{{ store.bestStreak }}</strong>
          <span class="text-muted">Recorde</span>
        </span>
      </div>

      <!-- Resumo -->
      <div class="mt-6 space-y-1 text-center text-lg">
        <p>{{ store.weekStreak }} {{ store.weekStreak === 1 ? 'semana seguida' : 'semanas seguidas' }}</p>
        <p>{{ store.daysThisYear }} {{ store.daysThisYear === 1 ? 'dia de leitura' : 'dias de leitura' }} em {{ currentYear }}</p>
      </div>

      <!-- Semana atual -->
      <ol class="mt-6 grid grid-cols-7" aria-label="Esta semana">
        <li
          v-for="item in week"
          :key="item.key"
          class="flex flex-col items-center gap-2"
          :aria-label="`${item.today ? 'Hoje' : item.name}, dia ${item.number}: ${item.read ? 'lido' : item.future ? 'ainda não chegou' : 'não lido'}`"
        >
          <span class="text-lg font-bold" aria-hidden="true">{{ item.letter }}</span>
          <span class="streak-day" :class="{ 'streak-day-today': item.today, 'streak-day-future': item.future }" aria-hidden="true">
            {{ item.number }}
            <span v-if="item.read" class="streak-day-dot" />
          </span>
        </li>
      </ol>

      <p class="mt-5 text-center text-sm text-muted">
        {{ store.readToday ? 'Leitura de hoje feita.' : 'Abra o versículo de hoje para manter a sequência.' }}
      </p>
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

// Dia mostrado ("AAAA-MM-DD"): hoje, ou um dia anterior escolhido nas setas
const todayKey = computed(() => store.today)
store.refreshToday()
const day = ref(todayKey.value)
const isToday = computed(() => day.value === todayKey.value)
const canGoBack = computed(() => day.value > FIRST_DAILY_DAY)

const dateOf = key => {
  const [year, month, date] = key.split('-').map(Number)
  return new Date(year, month - 1, date)
}

const changeDay = amount => {
  const next = addDays(day.value, amount)
  if (next > todayKey.value || next < FIRST_DAILY_DAY) return
  day.value = next
}

const dayLabel = computed(() => {
  const text = dateOf(day.value).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
})

const dailyRef = computed(() => dailyVerseRef(day.value))

const reference = computed(() => {
  const ref = dailyRef.value
  const verse = ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse
  return referenceName(ref.book_number, ref.chapter, verse)
})

/** Carrega o versículo do dia mostrado (ignora respostas de um dia já trocado) */
let request = 0
const load = async () => {
  const current = ++request
  const ref = dailyRef.value
  const end = ref.verse_end || ref.verse
  try {
    const chapter = await loadChapter(store.version, ref.book_number, ref.chapter)
    if (current === request) verses.value = chapter.filter(v => v.verse >= ref.verse && v.verse <= end)
  } catch {
    if (current === request) verses.value = []
  } finally {
    if (current === request) loading.value = false
  }
}

watch(day, load)

// O dia virou com o app aberto: quem estava no versículo de hoje passa para o novo
watch(todayKey, (now, before) => {
  if (day.value === before) day.value = now
  clearTimeout(readTimer)
  readTimer = setTimeout(markRead, 3000)
})

onMounted(async () => {
  await load()
  // Conta a leitura depois de alguns segundos com o versículo de hoje na tela
  readTimer = setTimeout(markRead, 3000)
})

let readTimer = null
onBeforeUnmount(() => clearTimeout(readTimer))

const markRead = () => {
  if (document.visibilityState !== 'visible' || !isToday.value || !verses.value.length) {
    readTimer = setTimeout(markRead, 3000)
    return
  }
  if (!store.markReadToday()) return
  const days = store.streak
  toast.success(days > 1 ? `Leitura registrada · ${days} dias seguidos` : 'Leitura de hoje registrada')
}

const streakSheet = ref(false)
const currentYear = computed(() => todayKey.value.slice(0, 4))

const streakText = computed(() => {
  const days = store.streak
  if (!days) return 'Nenhum dia seguido'
  return days === 1 ? '1 dia seguido' : `${days} dias seguidos`
})

/** Semana atual, de domingo a sábado */
const week = computed(() => {
  const read = new Set(store.readingDays)
  const names = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
  return weekOf(todayKey.value).map((key, index) => ({
    key,
    name: names[index],
    letter: names[index][0].toUpperCase(),
    number: Number(key.slice(8)),
    read: read.has(key),
    today: key === todayKey.value,
    future: key > todayKey.value
  }))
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
    fileName: `versiculo-do-dia-${day.value}-${format}.png`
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
