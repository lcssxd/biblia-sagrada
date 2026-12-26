<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header class="flex items-center justify-between gap-2">
      <button class="flex min-w-0 items-center space-x-2 outline-hidden" @click.prevent="goBack">
        <AppIcon name="arrow-long-left" class="size-5" />
        <h1 class="truncate">{{ heading }}</h1>
      </button>
      <button v-if="item?.blocks" class="icon-btn" title="Copiar" aria-label="Copiar" @click.prevent="copyItem">
        <AppIcon name="copy" class="size-5" />
      </button>
    </Header>

    <div class="relative min-h-0 flex-1 overflow-y-auto">
      <Loading v-if="loading" />
      <article v-else-if="item" class="px-5 pt-4 pb-6">
        <p class="text-sm text-muted select-none">{{ sectionName }}</p>
        <h2 class="mt-1 text-[1.15em] leading-snug font-semibold text-color-title">{{ item.title }}</h2>
        <p v-if="item.subtitle" class="mt-1 text-sm text-muted">{{ item.subtitle }}</p>

        <div v-if="item.blocks" class="mt-4 space-y-4 leading-relaxed">
          <div v-for="(block, index) in item.blocks" :key="index" class="flex gap-3">
            <span v-if="block.n" class="w-5 shrink-0 text-right text-muted tabular-nums select-none">{{ block.n }}</span>
            <p v-if="block.lines" class="min-w-0">
              <span v-for="(line, i) in block.lines" :key="i" class="block">
                <template v-if="verseNumber(line)"><span class="superscript">{{ verseNumber(line) }}</span> </template>{{ line.replace(/^\d+\s+/, '') }}
              </span>
            </p>
            <p v-else class="min-w-0 whitespace-pre-line">{{ block.text }}</p>
          </div>
        </div>
        <p v-else class="mt-4 text-muted">{{ work.missing }}</p>

        <div v-if="item.refs" class="mt-6 border-t border-gray-200 pt-3 text-sm dark:border-gray-600 old:border-brown-200">
          <h3 class="font-semibold select-none">Referências</h3>
          <p class="mt-1 leading-loose text-muted">
            <template v-for="(ref, index) in refs" :key="index">
              <NuxtLink v-if="ref.book" :to="bibleUrl(ref.book, ref.chapter, ref.verses)" class="underline underline-offset-4">{{ ref.text.trim() }}</NuxtLink>
              <template v-else>{{ ref.text }}</template>
            </template>
          </p>
        </div>

        <p v-if="work.credit" class="mt-6 text-sm text-muted">{{ work.credit }}</p>
      </article>
      <p v-else class="p-4 text-center text-muted">
        {{ failed ? 'Não foi possível carregar. Verifique a internet e tente de novo.' : 'Página não encontrada' }}
      </p>
    </div>

    <!-- Anterior e próximo -->
    <div v-if="item" class="flex shrink-0 items-center justify-between px-4 py-2">
      <button class="btn-prev-next" :disabled="!previous" aria-label="Anterior" title="Anterior" @click.prevent="open(previous)">
        <AppIcon name="chevron-left" class="size-5" />
      </button>
      <span class="text-sm text-muted tabular-nums select-none">{{ position + 1 }} de {{ entries.length }}</span>
      <button class="btn-prev-next" :disabled="!next" aria-label="Próximo" title="Próximo" @click.prevent="open(next)">
        <AppIcon name="chevron-right" class="size-5" />
      </button>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const { copy } = useCopy()

const { area, work: workId, item: itemId } = route.params
const work = findWork(area, workId)
const listUrl = `/library/${area}/${workId}`

const loading = ref(true)
const failed = ref(false)
const entries = shallowRef([])

const position = computed(() => entries.value.findIndex(entry => entry.item.id === itemId))
const item = computed(() => entries.value[position.value]?.item)
const sectionName = computed(() => entries.value[position.value]?.section)
const previous = computed(() => entries.value[position.value - 1]?.item)
const next = computed(() => entries.value[position.value + 1]?.item)
const heading = computed(() => (item.value && (work.label?.(item.value) || item.value.title)) || work?.name || 'Não encontrado')
useHead({ title: () => `${heading.value} · ${work?.name || 'Bíblia Sagrada'}` })
const refs = computed(() => parseRefs(item.value?.refs))

const verseNumber = line => /^(\d+)\s/.exec(line)?.[1]

onMounted(async () => {
  try {
    if (work) {
      const { sections } = await loadWork(work.id)
      entries.value = sections.flatMap(section => section.items.map(entry => ({ item: entry, section: section.name })))
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
})

// Anterior/próximo troca a página atual: "voltar" retorna direto à lista
const open = target => navigateTo(`${listUrl}/${target.id}`, { replace: true })

const goBack = () => {
  if (window.history.state?.back === listUrl) router.back()
  else navigateTo(listUrl, { replace: true })
}

const copyItem = () => {
  const body = item.value.blocks
    .map(block => (block.n ? `${block.n}. ` : '') + (block.text || block.lines.join('\n')))
    .join('\n\n')
  copy(`${item.value.title}\n\n${body}\n\n(${work.name})`)
}
</script>
