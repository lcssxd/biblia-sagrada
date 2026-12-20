<template>
  <div class="app" :style="{ fontFamily: fontFamilyStyle, fontSize: `${store.fontSize}px` }">
    <div class="body">
      <!-- Conteúdo: só ele rola; cabeçalho e menu ficam fixos -->
      <main class="relative min-h-0 flex-1 overflow-hidden">
        <slot />
      </main>
      <!-- Menu inferior fixo, com os avisos flutuando logo acima dele -->
      <div class="relative shrink-0">
        <div class="absolute inset-x-0 bottom-full z-50 mb-2 flex flex-col items-center gap-2 px-1">
          <UpdateApp />
          <InstallApp />
        </div>
        <NarrationPlayer />
        <Footer />
      </div>
    </div>
    <AppToasts />
  </div>
</template>

<script setup>
import { THEME_COLORS, useBibleStore } from '~/stores/bible'
import db from '~/assets/json/db.json'

const store = useBibleStore()
store.hydrate()

// Fontes do sistema (sem download): "Clássica" é a serifada que o app sempre usou
const fontFamilyStyle = computed(() =>
  (db.fontsFamily.find(font => font.id === store.fontFamily) || db.fontsFamily[0]).family
)

// Altura real visível (barra de endereço do celular) para navegadores sem "dvh"
const setViewportHeight = () => {
  document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`)
}

// Vira o dia (meia-noite de Brasília) mesmo com o app aberto ou voltando do fundo
let dayTimer = null
const refreshToday = () => store.refreshToday()
onMounted(() => {
  dayTimer = setInterval(refreshToday, 15000)
  document.addEventListener('visibilitychange', refreshToday)
})
onBeforeUnmount(() => {
  clearInterval(dayTimer)
  document.removeEventListener('visibilitychange', refreshToday)
})

// Lembrete diário: o service worker (ou o Android) precisa do horário, da versão e de saber se já leu hoje
const reminder = useReminder()
watch(
  () => [
    store.today,
    store.reminderEnabled,
    store.reminderTime,
    store.reminderSilent,
    store.readingDays.length,
    store.verseNotifications,
    store.version
  ],
  () => reminder.syncState().catch(() => undefined),
  { immediate: true }
)

// Pelo useHead: mudar a tag direto seria desfeito pelo Nuxt ao abrir
useHead({ meta: [{ name: 'theme-color', content: () => THEME_COLORS[store.theme] }] })

// Tela ligada: no app Android, conforme a preferência. No navegador, só enquanto
// narra, porque com a tela apagada a voz é cortada
const wakeLock = useWakeLock()
watch(() => (isNative ? store.keepAwake : store.narrating), wakeLock.setEnabled, { immediate: true })

onMounted(() => {
  setViewportHeight()
  window.addEventListener('resize', setViewportHeight)
})

onBeforeUnmount(() => window.removeEventListener('resize', setViewportHeight))
</script>
