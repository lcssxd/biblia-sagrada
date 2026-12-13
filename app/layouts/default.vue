<template>
  <div class="app" :style="{ fontFamily: fontFamilyStyle, fontSize: `${store.fontSize}px` }">
    <div class="body">
      <div class="relative flex-1 overflow-hidden">
        <slot />
      </div>
      <div class="absolute inset-x-0 bottom-16 z-50 flex flex-col items-center gap-2 px-1">
        <UpdateApp />
        <InstallApp />
      </div>
      <Footer />
    </div>
    <AppToasts />
  </div>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
store.hydrate()

// "Automática" mantém a fonte serifada que o app sempre usou
const fontFamilyStyle = computed(() =>
  store.fontFamily === 'auto' ? '"Times New Roman", Times, ui-serif, serif' : store.fontFamily
)

const setViewportHeight = () => {
  document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`)
}

onMounted(() => {
  setViewportHeight()
  window.addEventListener('resize', setViewportHeight)
})

onBeforeUnmount(() => window.removeEventListener('resize', setViewportHeight))
</script>
