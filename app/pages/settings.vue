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
          <div class="flex flex-col gap-2 p-2 select-none">
            <span>Espaçamento entre linhas</span>
            <div class="relative">
              <select
                :value="store.lineHeight"
                class="settings-field"
                aria-label="Espaçamento entre linhas"
                @change="store.setLineHeight($event.target.value)"
              >
                <option v-for="item in db.lineHeights" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
            </div>
          </div>
          <div class="flex items-center justify-between gap-4 p-2 select-none">
            <span id="label-paragraph">
              Texto corrido
              <span class="block text-sm text-muted">Versículos em parágrafo, em vez de um por linha</span>
            </span>
            <button
              class="switch"
              role="switch"
              aria-labelledby="label-paragraph"
              :aria-checked="store.paragraphMode"
              @click.prevent="store.setParagraphMode(!store.paragraphMode)"
            ><span class="switch-thumb" /></button>
          </div>
          <div class="flex items-center justify-between gap-4 p-2 select-none">
            <span id="label-justify">Texto justificado</span>
            <button
              class="switch"
              role="switch"
              aria-labelledby="label-justify"
              :aria-checked="store.justify"
              @click.prevent="store.setJustify(!store.justify)"
            ><span class="switch-thumb" /></button>
          </div>
          <!-- Só no app Android: no navegador a tela já fica ligada enquanto narra -->
          <div v-if="isNative" class="flex items-center justify-between gap-4 p-2 select-none">
            <span id="label-keep-awake">
              Manter a tela ligada
              <span class="block text-sm text-muted">A tela não apaga enquanto o app estiver aberto</span>
            </span>
            <button
              class="switch"
              role="switch"
              aria-labelledby="label-keep-awake"
              :aria-checked="store.keepAwake"
              @click.prevent="store.setKeepAwake(!store.keepAwake)"
            ><span class="switch-thumb" /></button>
          </div>
          <div class="p-3">
            <p class="text-sm text-muted select-none">Pré-visualização</p>
            <p :class="{ 'text-justify': store.justify }" :style="{ lineHeight: store.lineHeightValue }">
              <span class="superscript">16</span>
              <span class="j-tag">Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.</span>
              <template v-if="store.paragraphMode">
                {{ ' ' }}<span class="superscript">17</span>
                <span class="j-tag">Porque Deus enviou o seu Filho ao mundo, não para que julgasse o mundo…</span>
              </template>
            </p>
          </div>
        </div>
      </section>

      <!-- Narração -->
      <section v-if="narrationSupported" class="flex flex-col">
        <h2 class="title">Narração</h2>
        <NarrationOptions sample />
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

      <!-- Lembrete diário -->
      <section class="flex flex-col">
        <h2 class="title">{{ isNative ? 'Notificações' : 'Lembrete diário' }}</h2>
        <div class="divider-y">
          <template v-if="reminder.supported">
            <!-- Só no app Android: o navegador não acorda em horários marcados -->
            <div v-if="isNative" class="flex items-center justify-between gap-4 p-2 select-none">
              <span id="label-verse-notifications">
                Versículo do dia
                <span class="block text-sm text-muted">O texto chega 3 vezes ao dia, em horários variados entre 8h e 21h, até você ler</span>
              </span>
              <button
                class="switch"
                role="switch"
                aria-labelledby="label-verse-notifications"
                :aria-checked="store.verseNotifications"
                :disabled="reminderBusy"
                @click.prevent="toggleVerseNotifications"
              ><span class="switch-thumb" /></button>
            </div>
            <div class="flex items-center justify-between gap-4 p-2 select-none">
              <span v-if="isNative" id="label-reminder">
                Lembrete da sequência
                <span class="block text-sm text-muted">Avisa quantos dias seguidos você já leu, se ainda não leu até o horário escolhido</span>
              </span>
              <span v-else id="label-reminder">
                Lembrar do versículo do dia
                <span class="block text-sm text-muted">Uma notificação por dia, se você ainda não leu</span>
              </span>
              <button
                class="switch"
                role="switch"
                aria-labelledby="label-reminder"
                :aria-checked="store.reminderEnabled"
                :disabled="reminderBusy"
                @click.prevent="toggleReminder"
              ><span class="switch-thumb" /></button>
            </div>
            <label v-if="store.reminderEnabled" class="flex items-center justify-between gap-4 p-2 select-none">
              <span>
                Horário
                <span class="block text-sm text-muted">Horário de Brasília. O aviso chega a partir dele; o momento exato quem decide é o celular</span>
              </span>
              <input
                type="time"
                class="settings-field w-auto shrink-0 pr-3"
                :value="store.reminderTime"
                @change="store.setReminderTime($event.target.value)"
              >
            </label>
            <template v-if="store.reminderEnabled || (isNative && store.verseNotifications)">
              <div class="flex items-center justify-between gap-4 p-2 select-none">
                <span id="label-reminder-silent">
                  Notificação silenciosa
                  <span class="block text-sm text-muted">Sem som nem vibração</span>
                </span>
                <button
                  class="switch"
                  role="switch"
                  aria-labelledby="label-reminder-silent"
                  :aria-checked="store.reminderSilent"
                  @click.prevent="store.setReminderSilent(!store.reminderSilent)"
                ><span class="switch-thumb" /></button>
              </div>
              <button class="flex items-center justify-between p-2 text-left outline-hidden select-none" @click.prevent="testReminder">
                <span>Testar notificação</span>
                <AppIcon name="bell" class="size-5" />
              </button>
            </template>
          </template>
          <p v-else class="p-2 text-sm text-muted select-none">
            Este navegador não permite lembretes com o app fechado. Eles funcionam no Chrome do Android,
            com o app instalado na tela inicial.
          </p>
        </div>
      </section>

      <!-- Offline (no app Android todas as versões já vêm junto) -->
      <section v-if="offline.supported && !isNative" class="flex flex-col">
        <h2 class="title">Ler sem internet</h2>
        <p class="px-2 pt-2 text-sm text-muted select-none">
          Baixe as versões para ler mesmo sem conexão. Cada uma ocupa cerca de 4 MB no aparelho.
        </p>
        <div class="divider-y">
          <div v-for="item in db.versions" :key="item.abbrev" class="flex items-center justify-between gap-3 p-2 select-none">
            <span class="min-w-0">
              <strong>{{ item.abbrev }}</strong>
              <span class="block truncate text-sm text-muted">
                <template v-if="offline.state[item.abbrev].downloading">
                  Baixando… {{ progressOf(item.abbrev) }}%
                </template>
                <template v-else-if="isSaved(item.abbrev)">Disponível sem internet</template>
                <template v-else>{{ item.description }}</template>
              </span>
            </span>
            <button
              v-if="isSaved(item.abbrev)"
              class="btn-font shrink-0"
              :title="`Remover ${item.abbrev} do aparelho`"
              :aria-label="`Remover ${item.abbrev} do aparelho`"
              @click.prevent="removeOffline(item.abbrev)"
            ><AppIcon name="trash" class="size-5" /></button>
            <button
              v-else
              class="btn-font shrink-0"
              :disabled="offline.state[item.abbrev].downloading"
              :title="`Baixar ${item.abbrev}`"
              :aria-label="`Baixar ${item.abbrev} para ler sem internet`"
              @click.prevent="downloadOffline(item.abbrev)"
            ><AppIcon :name="offline.state[item.abbrev].downloading ? 'arrow-path' : 'arrow-down-tray'" class="size-5" :class="{ 'animate-spin': offline.state[item.abbrev].downloading }" /></button>
          </div>
        </div>
      </section>

      <!-- Preferências -->
      <section class="flex flex-col">
        <h2 class="title">Preferências</h2>
        <div class="divider-y">
          <button class="p-2 text-left outline-hidden select-none" @click.prevent="exportSettings">
            Exportar preferências, favoritos, marcações e sequência
          </button>
          <input ref="importInput" type="file" accept="application/json,.json" class="hidden" @change="importSettings">
          <button class="p-2 text-left outline-hidden select-none" @click.prevent="importInput.click()">
            Importar preferências, favoritos, marcações e sequência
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
            v-if="updateAvailable"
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

const narrationSupported = speechSupported()
const reminder = useReminder()
const reminderBusy = ref(false)

const toggleReminder = async () => {
  reminderBusy.value = true
  try {
    if (store.reminderEnabled) {
      await reminder.disable()
      toast.info('Lembrete desligado')
      return
    }
    const result = await reminder.enable()
    if (result === 'ok') toast.success(`Lembrete ligado para as ${store.reminderTime}`)
    else if (result === 'denied') {
      toast.error(`Notificações bloqueadas. Libere nas configurações do ${isNative ? 'Android' : 'navegador'}.`)
    }
    else if (result === 'install') toast.error('Instale o app na tela inicial para receber lembretes')
    else toast.error('Este navegador não permite lembretes')
  } finally {
    reminderBusy.value = false
  }
}

const toggleVerseNotifications = async () => {
  reminderBusy.value = true
  try {
    const enabled = !store.verseNotifications
    const result = await reminder.setVerseNotifications(enabled)
    if (result === 'denied') toast.error('Notificações bloqueadas. Libere nas configurações do Android.')
    else toast.success(enabled ? 'Versículo do dia ligado' : 'Versículo do dia desligado')
  } finally {
    reminderBusy.value = false
  }
}

const testReminder = async () => {
  if (!(await reminder.test())) toast.error('Não foi possível mostrar a notificação')
}
const offline = useOfflineVersions()
onMounted(offline.refresh)

const isSaved = version => offline.state[version].saved === offline.state[version].total
const progressOf = version => Math.round((offline.state[version].saved / offline.state[version].total) * 100)

const downloadOffline = async version => {
  const ok = await offline.download(version)
  if (ok) toast.success(`${version} disponível sem internet`)
  else toast.error('Não foi possível baixar. Verifique a conexão.')
}

const removeOffline = async version => {
  await offline.remove(version)
  toast.info(`${version} removida do aparelho`)
}

const importInput = ref(null)
const checking = ref(false)
const nativeUpdate = useNativeUpdate()
const updateAvailable = computed(() => (isNative ? nativeUpdate.available.value : $pwa?.needRefresh))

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

const exportSettings = async () => {
  const data = {
    version: store.version,
    theme: store.theme,
    fontSize: store.fontSize,
    fontFamily: store.fontFamily,
    lineHeight: store.lineHeight,
    justify: store.justify,
    paragraphMode: store.paragraphMode,
    keepAwake: store.keepAwake,
    speechRate: store.speechRate,
    speechContinuous: store.speechContinuous,
    reminderTime: store.reminderTime,
    reminderSilent: store.reminderSilent,
    verseNotifications: store.verseNotifications,
    readingDays: store.readingDays,
    favoriteVerses: store.favoriteVerses,
    marks: store.marks
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const name = 'biblia-sagrada-export.json'
  if (isNative) {
    // Dentro do app não há "baixar arquivo": o Android pergunta onde guardar
    return shareNativeFile(blob, name).catch(() => toast.error('Não foi possível exportar'))
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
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
      if (imported.lineHeight) store.setLineHeight(imported.lineHeight)
      if (typeof imported.justify === 'boolean') store.setJustify(imported.justify)
      if (typeof imported.paragraphMode === 'boolean') store.setParagraphMode(imported.paragraphMode)
      if (typeof imported.keepAwake === 'boolean') store.setKeepAwake(imported.keepAwake)
      if (imported.speechRate) store.setSpeechRate(imported.speechRate)
      if (typeof imported.speechContinuous === 'boolean') store.setSpeechContinuous(imported.speechContinuous)
      if (typeof imported.reminderTime === 'string') store.setReminderTime(imported.reminderTime)
      if (typeof imported.reminderSilent === 'boolean') store.setReminderSilent(imported.reminderSilent)
      if (typeof imported.verseNotifications === 'boolean') store.setVerseNotifications(imported.verseNotifications)
      if (Array.isArray(imported.readingDays)) store.setReadingDays([...store.readingDays, ...imported.readingDays])
      if (imported.marks && typeof imported.marks === 'object') store.setMarks({ ...store.marks, ...imported.marks })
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
  if (!window.confirm('Restaurar fonte, leitura, tema e versão para o padrão? Seus favoritos, marcações, sequência e lembrete serão mantidos.')) return
  store.setVersion(db.versions[0].abbrev)
  store.setTheme(db.themes[0].id)
  store.setFontSize(18)
  store.setFontFamily(db.fontsFamily[0].id)
  store.setLineHeight('normal')
  store.setJustify(false)
  store.setParagraphMode(false)
  store.setKeepAwake(false)
  store.setSpeechVoice('')
  store.setSpeechRate(0.95)
  store.setSpeechContinuous(true)
  store.setReminderTime('08:00')
  store.setReminderSilent(false)
  store.setVerseNotifications(false)
  toast.success('Configurações restauradas')
}

const checkUpdates = async () => {
  checking.value = true
  try {
    if (isNative) {
      await nativeUpdate.check()
    } else {
      await $checkForUpdates?.()
      // Dá um tempo para o novo service worker ser baixado
      await new Promise(resolve => setTimeout(resolve, 1500))
    }
    if (!updateAvailable.value) toast.info('Você já está na versão mais recente')
  } catch {
    toast.error('Não foi possível verificar. Confira sua internet')
  } finally {
    checking.value = false
  }
}

const applyUpdate = async () => {
  if (isNative) return nativeUpdate.download()
  await $pwa.updateServiceWorker(true)
  setTimeout(() => window.location.reload(), 1500)
}
</script>
