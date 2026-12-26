<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header>
      <NuxtLink :to="`/library/${route.params.area}`" class="flex w-fit max-w-full cursor-pointer items-center space-x-2 outline-hidden">
        <AppIcon name="arrow-long-left" class="size-5" />
        <h1 class="truncate">{{ work?.name || 'Não encontrado' }}</h1>
      </NuxtLink>
    </Header>

    <!-- Busca e partes ficam fixas; só a lista rola -->
    <div class="relative shrink-0 text-color">
      <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <AppIcon name="magnifying-glass" class="size-5" />
      </span>
      <input
        v-model="query"
        type="search"
        class="input-field"
        :placeholder="work?.search"
        :aria-label="work?.search"
        autocomplete="off"
      >
    </div>
    <ChipBar v-if="visible.length" :names="names" :active="active" label="Partes" @select="goTo" />

    <div ref="scroller" class="relative min-h-0 flex-1 overflow-y-auto pb-24" @scroll.passive="onScroll">
      <Loading v-if="loading" />
      <template v-else>
        <section v-for="section in visible" :key="section.name" data-section>
          <!-- Fica no topo até a próxima parte chegar e tomar o lugar -->
          <h2 class="title sticky top-0 z-10 rounded-none">{{ section.name }}</h2>
          <div class="divider-y">
            <NuxtLink
              v-for="item in section.items"
              :key="item.id"
              :to="`/library/${route.params.area}/${route.params.work}/${item.id}`"
              class="flex gap-3 px-3 py-2.5 outline-hidden select-none"
            >
              <span v-if="itemNumber(item)" class="w-12 shrink-0 text-right whitespace-nowrap text-muted tabular-nums">{{ itemNumber(item) }}</span>
              <span class="min-w-0">
                <span class="block">{{ item.title }}</span>
                <span v-if="item.subtitle" class="block text-sm text-muted">{{ item.subtitle }}</span>
              </span>
            </NuxtLink>
          </div>
        </section>
        <p v-if="!visible.length" class="p-4 text-center text-muted">
          {{ failed ? 'Não foi possível carregar. Verifique a internet e tente de novo.' : 'Nada encontrado' }}
        </p>
      </template>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const work = findWork(route.params.area, route.params.work)
useHead({ title: `${work?.name || 'Não encontrado'} · Bíblia Sagrada` })
const saved = libraryPosition.get(route.params.work)

const loading = ref(true)
const failed = ref(false)
const sections = shallowRef([])
const query = ref(saved?.query || '')
const visible = computed(() => filterSections(sections.value, query.value))
const names = computed(() => visible.value.map(section => section.name))

const scroller = ref(null)
const active = ref(0)

const sectionTops = () => [...scroller.value.querySelectorAll('[data-section]')].map(el => el.offsetTop)

/** Parte que está no topo da lista (no fim da rolagem, a última) */
const updateActive = () => {
  const el = scroller.value
  if (!el) return
  const tops = sectionTops()
  const atEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 2
  const current = atEnd ? tops.length - 1 : tops.findLastIndex(top => top <= el.scrollTop + 8)
  active.value = Math.max(0, current)
}

// Parte tocada: continua marcada até a próxima rolagem feita pela pessoa
let jumping = false

const onScroll = () => {
  if (jumping) jumping = false
  else updateActive()
}

const goTo = index => {
  const el = scroller.value
  const before = el.scrollTop
  el.scrollTop = sectionTops()[index]
  jumping = el.scrollTop !== before
  active.value = index
}

watch(query, async () => {
  await nextTick()
  if (scroller.value) scroller.value.scrollTop = 0
  active.value = 0
})

onMounted(async () => {
  try {
    if (work) sections.value = (await loadWork(work.id)).sections
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
  await nextTick()
  if (!scroller.value) return
  scroller.value.scrollTop = saved?.top || 0
  updateActive()
})

onBeforeRouteLeave(to => {
  // Só guarda o ponto ao abrir um item; saindo da obra, recomeça do início
  if (to.params.item) libraryPosition.set(route.params.work, { query: query.value, top: scroller.value?.scrollTop || 0 })
  else libraryPosition.delete(route.params.work)
})
</script>
