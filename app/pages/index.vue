<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between">
      <h1 class="min-w-0 truncate">{{ greeting }}</h1>
      <div class="flex shrink-0 items-center gap-1">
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
        <NuxtLink to="/library/study" class="icon-btn" aria-label="Estudo" title="Estudo">
          <AppIcon name="academic-cap" class="size-6" />
        </NuxtLink>
        <NuxtLink to="/library/music" class="icon-btn" aria-label="Músicas" title="Músicas">
          <AppIcon name="musical-note" class="size-5" />
        </NuxtLink>
      </div>
    </Header>
    <div class="relative min-h-0 flex-1">
      <Loading v-if="loading" />
      <div v-else class="flex size-full min-h-0 flex-col justify-between gap-4 p-4">
        <!-- Quadro: toque para ver em tela cheia; as ações ficam sobre o sombreado -->
        <div v-if="verses.length" class="daily-card">
          <button class="daily-card-text" aria-label="Abrir o versículo do dia em tela cheia" @click.prevent="openFull">
            <span class="shrink-0 text-sm">{{ title }}</span>
            <span class="shrink-0 text-[1.1em] font-semibold">{{ reference }} {{ store.version }}</span>
            <span ref="cardText" class="mt-2 min-h-0 w-full flex-1 overflow-hidden" :class="{ 'daily-card-cut': cut }">
              <DailyText :verses="verses" class="text-[1.3em] leading-snug" />
            </span>
          </button>
          <DailyActions class="daily-shade shrink-0 px-3 pt-6 pb-3" @select="runAction" />
        </div>
        <p v-else class="px-2 text-color select-none">Nenhum versículo encontrado</p>
        <!-- Continuar de onde parou -->
        <NuxtLink v-if="lastRead" :to="lastRead.url" class="continue-card shrink-0">
          <span class="min-w-0">
            <span class="block text-sm text-muted">Continuar lendo</span>
            <span class="block truncate font-semibold">{{ lastRead.label }}</span>
          </span>
          <AppIcon name="arrow-right" class="size-5 shrink-0" />
        </NuxtLink>
      </div>
    </div>

    <!-- Tela cheia: só o texto rola -->
    <Teleport to=".app">
      <Transition name="fade">
        <div v-if="full && verses.length" class="daily-full" role="dialog" aria-modal="true" aria-label="Versículo do Dia">
          <div class="relative flex h-full w-full max-w-2xl flex-col pb-28">
            <div class="flex shrink-0 items-start justify-between gap-3 px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3">
              <div class="min-w-0">
                <h2 class="text-sm">{{ title }}</h2>
                <p class="text-[1.2em] font-semibold">{{ reference }} {{ store.version }}</p>
              </div>
              <button class="icon-btn -mr-2" title="Fechar" aria-label="Fechar" @click.prevent="closeFull">
                <AppIcon name="x-mark" class="size-6" />
              </button>
            </div>
            <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-6 [scrollbar-width:none]">
              <DailyText :verses="verses" class="text-[1.65em] leading-normal" />
            </div>
          </div>
          <div class="daily-shade absolute inset-x-0 bottom-0 flex justify-center px-4 pt-12 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <DailyActions class="w-full max-w-2xl" @select="runAction" />
          </div>
        </div>
      </Transition>
    </Teleport>

    <BottomSheet :open="sheet === 'more'" title="Mais opções" @close="sheet = null">
      <div class="flex flex-col gap-2">
        <button v-for="option in moreOptions" :key="option.id" class="share-option" @click.prevent="runAction(option.id)">
          <AppIcon :name="option.icon" class="size-6 shrink-0" />
          <span class="font-semibold">{{ option.name }}</span>
        </button>
      </div>
    </BottomSheet>

    <BottomSheet :open="sheet === 'image'" title="Compartilhar como imagem" @close="sheet = null">
      <ImageFormatOptions @select="shareAsImage" />
    </BottomSheet>

    <CompareSheet
      :open="sheet === 'compare'"
      :label="reference"
      :book-number="dailyRef.book_number"
      :chapter="dailyRef.chapter"
      :verses="verses.map(v => v.verse)"
      @close="sheet = null"
    />

    <!-- Dias anteriores -->
    <BottomSheet :open="sheet === 'days'" title="Dias anteriores" @close="sheet = null">
      <div class="divider-y">
        <button
          v-for="item in days"
          :key="item.key"
          class="flex items-center justify-between gap-3 py-3 text-left select-none"
          :aria-current="item.key === day ? 'date' : undefined"
          @click.prevent="pickDay(item.key)"
        >
          <span class="min-w-0">
            <span class="block text-sm text-muted">{{ item.label }}</span>
            <span class="block font-semibold">{{ item.reference }}</span>
          </span>
          <AppIcon v-if="item.key === day" name="check" class="size-5 shrink-0" />
        </button>
      </div>
      <button v-if="days.length === daysShown" class="title mt-2 w-full" @click.prevent="daysShown += 30">Mostrar mais</button>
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
const route = useRoute()
const router = useRouter()
const toast = useToast()

const loading = ref(true)
const verses = ref([])

// Dia mostrado ("AAAA-MM-DD"): hoje, ou um dia anterior escolhido nas setas
const todayKey = computed(() => store.today)
store.refreshToday()
// Na tela cheia o dia vai no endereço, para voltar a ele depois de abrir o capítulo
const dayInUrl = String(route.query.day || '')
const validDay = /^\d{4}-\d{2}-\d{2}$/.test(dayInUrl) && dayInUrl >= FIRST_DAILY_DAY && dayInUrl <= todayKey.value
const day = ref(validDay ? dayInUrl : todayKey.value)
const isToday = computed(() => day.value === todayKey.value)

const dateOf = key => {
  const [year, month, date] = key.split('-').map(Number)
  return new Date(year, month - 1, date)
}

const labelOf = key => {
  const text = dateOf(key).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const title = computed(() =>
  isToday.value
    ? 'Versículo do Dia'
    : `Versículo do Dia · ${dateOf(day.value).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`
)

// Atualizada ao voltar para o app, que pode ficar aberto o dia todo
const greeting = ref('')
const updateGreeting = () => {
  const hour = new Date().getHours()
  greeting.value = hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite'
}
updateGreeting()

const dailyRef = computed(() => dailyVerseRef(day.value))

const referenceOf = ref =>
  referenceName(ref.book_number, ref.chapter, ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse)

const reference = computed(() => referenceOf(dailyRef.value))

/** Painel aberto: 'more' | 'image' | 'compare' | 'days' | null */
const sheet = ref(null)

const daysShown = ref(30)
const days = computed(() => {
  const list = []
  for (let key = todayKey.value; list.length < daysShown.value && key >= FIRST_DAILY_DAY; key = addDays(key, -1)) {
    list.push({ key, label: key === todayKey.value ? 'Hoje' : labelOf(key), reference: referenceOf(dailyVerseRef(key)) })
  }
  return list
})

const pickDay = key => {
  day.value = key
  sheet.value = null
  if (full.value) navigateTo(fullUrl(), { replace: true })
}

// Tela cheia no endereço: o "voltar" do celular fecha
const full = computed(() => route.query.view === 'full')
const fullUrl = () => ({ path: '/', query: { view: 'full', ...(isToday.value ? {} : { day: day.value }) } })
const openFull = () => navigateTo(fullUrl())
const closeFull = () => {
  if (window.history.state?.back === '/') router.back()
  else navigateTo('/', { replace: true })
}
const onKey = event => {
  if (event.key === 'Escape' && full.value && !sheet.value) closeFull()
}
watch(full, () => { sheet.value = null })

// Texto maior que o quadro: some aos poucos embaixo
const cardText = ref(null)
const cut = ref(false)
const measure = () => {
  const el = cardText.value
  cut.value = !!el && el.scrollHeight > el.clientHeight + 1
}
let observer = null
watch(cardText, el => {
  observer?.disconnect()
  if (!el) return
  observer = new ResizeObserver(measure)
  observer.observe(el)
})
watch(verses, () => nextTick(measure))

onMounted(() => {
  window.addEventListener('keydown', onKey)
  document.addEventListener('visibilitychange', updateGreeting)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', updateGreeting)
  window.removeEventListener('keydown', onKey)
  observer?.disconnect()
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
const { shareText } = useShareText()
const { copy } = useCopy()
const fontFamily = computed(() => (db.fontsFamily.find(f => f.id === store.fontFamily) || db.fontsFamily[0]).family)

const plainText = () => verses.value.map(v => verseToPlain(v.text)).join(' ')

const shareAsImage = format => {
  sheet.value = null
  return shareImage({
    text: plainText(),
    reference: `${reference.value} ${store.version}`,
    theme: store.theme,
    fontFamily: fontFamily.value,
    format,
    fileName: `versiculo-do-dia-${day.value}-${format}.png`
  })
}

const passageUrl = () => {
  const ref = dailyRef.value
  return bibleUrl(findBook(ref.book_number), ref.chapter, ref.verse_end ? `${ref.verse}-${ref.verse_end}` : ref.verse)
}

const moreOptions = [
  { id: 'compare', name: 'Comparar versões', icon: 'arrows-right-left' },
  { id: 'copy', name: 'Copiar', icon: 'copy' },
  { id: 'days', name: 'Dias anteriores', icon: 'calendar' }
]

const runAction = action => {
  if (action === 'copy') {
    sheet.value = null
    return copy(`"${plainText()}" (${reference.value} ${store.version})`)
  }
  if (action === 'chapter') return navigateTo(passageUrl())
  if (action === 'share') {
    return shareText({
      label: reference.value,
      version: store.version,
      text: plainText(),
      url: window.location.origin + passageUrl()
    })
  }
  sheet.value = action
}
</script>
