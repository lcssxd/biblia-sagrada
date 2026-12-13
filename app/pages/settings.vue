<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header>
      <h1>Configurações</h1>
    </Header>
    <div class="min-h-0 flex-1 overflow-y-auto pb-24">
      <!-- Leitura -->
      <section class="flex flex-col">
        <h2 class="title">Leitura</h2>
        <div class="divider-y">
          <div class="flex items-center justify-between p-2 select-none">
            <span>Tamanho da fonte</span>
            <div class="flex items-center gap-2">
              <button
                class="btn-font"
                :disabled="isFontSizeMin"
                title="Diminuir fonte"
                aria-label="Diminuir fonte"
                @click.prevent="store.setFontSize(store.fontSize - 2)"
              ><AppIcon name="minus" class="size-5" /></button>
              <span class="w-12 text-center text-sm tabular-nums" aria-live="polite">{{ store.fontSize }}px</span>
              <button
                class="btn-font"
                :disabled="isFontSizeMax"
                title="Aumentar fonte"
                aria-label="Aumentar fonte"
                @click.prevent="store.setFontSize(store.fontSize + 2)"
              ><AppIcon name="plus" class="size-5" /></button>
            </div>
          </div>
          <div class="flex flex-col gap-2 p-2 select-none">
            <span>Estilo da fonte</span>
            <div class="relative">
              <select
                :value="store.fontFamily"
                class="settings-field"
                :style="{ fontFamily: currentFont.family }"
                aria-label="Estilo da fonte"
                @change="store.setFontFamily($event.target.value)"
              >
                <option v-for="item in db.fontsFamily" :key="item.id" :value="item.id" :style="{ fontFamily: item.family }">
                  {{ item.name }}
                </option>
              </select>
              <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
            </div>
          </div>
          <div class="p-3">
            <p class="text-sm text-muted select-none">Pré-visualização</p>
            <p class="leading-relaxed">
              <span class="superscript">16</span>
              <span class="j-tag">Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito…</span>
            </p>
          </div>
        </div>
      </section>

      <!-- Tema -->
      <section class="flex flex-col">
        <h2 class="title">Tema</h2>
        <div class="grid grid-cols-3 gap-2 p-2">
          <button
            v-for="item in db.themes"
            :key="item.id"
            class="flex flex-col items-center gap-1 rounded-lg border-2 p-2 outline-hidden select-none"
            :class="store.theme === item.id ? 'border-current' : 'border-transparent'"
            :aria-pressed="store.theme === item.id"
            @click.prevent="store.setTheme(item.id)"
          >
            <span class="flex h-8 w-full overflow-hidden rounded-md border border-black/10">
              <span class="w-1/2" :style="{ background: themePreview[item.id][0] }" />
              <span class="w-1/2" :style="{ background: themePreview[item.id][1] }" />
            </span>
            <span class="text-base">{{ item.name }}</span>
          </button>
        </div>
      </section>

      <!-- Versão -->
      <section class="flex flex-col">
        <h2 class="title">Versão</h2>
        <div class="flex flex-col gap-1 p-2">
          <div class="relative">
            <select
              :value="store.version"
              class="settings-field"
              aria-label="Versão da Bíblia"
              @change="changeVersion($event.target.value)"
            >
              <option v-for="item in db.versions" :key="item.abbrev" :value="item.abbrev">
                {{ item.abbrev }} — {{ item.description }}
              </option>
            </select>
            <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
          </div>
          <p class="px-1 text-sm text-muted select-none">{{ currentVersion?.copyright }}</p>
        </div>
      </section>

      <!-- Preferências -->
      <section class="flex flex-col">
        <h2 class="title">Preferências</h2>
        <div class="divider-y">
          <button class="p-2 text-left outline-hidden select-none" @click.prevent="exportSettings">
            Exportar preferências e favoritos
          </button>
          <input ref="importInput" type="file" accept="application/json,.json" class="hidden" @change="importSettings">
          <button class="p-2 text-left outline-hidden select-none" @click.prevent="importInput.click()">
            Importar preferências e favoritos
          </button>
          <button class="p-2 text-left outline-hidden select-none" @click.prevent="resetSettings">
            Restaurar configurações padrão
          </button>
        </div>
      </section>

      <!-- Aplicativo -->
      <section class="flex flex-col">
        <h2 class="title">Aplicativo</h2>
        <div class="divider-y">
          <button
            v-if="$pwa?.needRefresh"
            class="flex items-center justify-between p-2 text-left font-semibold outline-hidden select-none"
            @click.prevent="applyUpdate"
          >
            <span>Nova versão disponível — Atualizar agora</span>
            <AppIcon name="arrow-path" class="size-5" />
          </button>
          <button
            v-else
            class="flex items-center justify-between p-2 text-left outline-hidden select-none"
            :disabled="checking"
            @click.prevent="checkUpdates"
          >
            <span>{{ checking ? 'Verificando…' : 'Verificar atualizações' }}</span>
            <AppIcon name="arrow-path" class="size-5" :class="{ 'animate-spin': checking }" />
          </button>
          <NuxtLink to="/about" class="flex items-center justify-between p-2 text-left outline-hidden select-none">
            <span>Sobre</span>
            <span class="text-sm text-muted">v{{ appVersion }}</span>
          </NuxtLink>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { db } = useBooks()
const toast = useToast()
const { $pwa, $checkForUpdates } = useNuxtApp()
const appVersion = useRuntimeConfig().public.appVersion

const importInput = ref(null)
const checking = ref(false)

const themePreview = {
  light: ['#f9fafb', '#d1d5db'],
  dark: ['#1f2937', '#374151'],
  old: ['rgb(243, 233, 224)', '#916442']
}

const currentFont = computed(() => db.fontsFamily.find(f => f.id === store.fontFamily) || db.fontsFamily[0])
const currentVersion = computed(() => db.versions.find(v => v.abbrev === store.version))

const isFontSizeMin = computed(() => store.fontSize <= store.fontSizeMin)
const isFontSizeMax = computed(() => store.fontSize >= store.fontSizeMax)

const changeVersion = version => {
  if (version === store.version) return
  store.setVersion(version)
  toast.success(`Versão ${version} selecionada`)
}

const exportSettings = () => {
  const data = {
    version: store.version,
    theme: store.theme,
    fontSize: store.fontSize,
    fontFamily: store.fontFamily,
    favoriteVerses: store.favoriteVerses
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'biblia-sagrada-export.json'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const isValidFavorite = item =>
  item && Number.isInteger(item.book_number) && Number.isInteger(item.chapter) && Number.isInteger(item.verse)

const importSettings = event => {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = e => {
    try {
      const imported = JSON.parse(e.target.result)
      if (!imported || typeof imported !== 'object') throw new Error('Arquivo inválido')
      if (imported.version) store.setVersion(imported.version)
      if (imported.theme) store.setTheme(imported.theme)
      if (imported.fontSize) store.setFontSize(imported.fontSize)
      if (imported.fontFamily) store.setFontFamily(imported.fontFamily)
      if (Array.isArray(imported.favoriteVerses)) {
        store.setFavoriteVerses(imported.favoriteVerses.filter(isValidFavorite))
      }
      toast.success('Preferências atualizadas')
    } catch (error) {
      console.error('Erro ao importar:', error)
      toast.error('Formato incompatível')
    } finally {
      event.target.value = ''
    }
  }
  reader.readAsText(file, 'UTF-8')
}

const resetSettings = () => {
  if (!window.confirm('Restaurar fonte, tema e versão para o padrão? Seus favoritos serão mantidos.')) return
  store.setVersion(db.versions[0].abbrev)
  store.setTheme(db.themes[0].id)
  store.setFontSize(18)
  store.setFontFamily(db.fontsFamily[0].id)
  toast.success('Configurações restauradas')
}

const checkUpdates = async () => {
  checking.value = true
  try {
    await $checkForUpdates?.()
    // Dá um tempo para o novo service worker ser baixado
    await new Promise(resolve => setTimeout(resolve, 1500))
    if (!$pwa?.needRefresh) toast.info('Você já está na versão mais recente')
  } finally {
    checking.value = false
  }
}

const applyUpdate = async () => {
  await $pwa.updateServiceWorker(true)
  setTimeout(() => window.location.reload(), 1500)
}
</script>
