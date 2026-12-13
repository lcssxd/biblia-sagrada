<template>
  <Transition name="fade">
    <div v-if="store.installAppButton && showBanner && !$pwa?.needRefresh" class="banner w-full max-w-full">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex min-w-0 flex-1 basis-48 items-center gap-3">
          <AppIcon name="install" class="size-6 min-w-6 text-color" />
          <p class="text-color">Deseja instalar o aplicativo <strong>Sagrada Escritura</strong>?</p>
        </div>
        <div class="ml-auto flex shrink-0 gap-3">
          <button class="banner-btn-primary" @click.prevent="installApp">Sim</button>
          <button class="banner-btn-secondary" @click.prevent="closeBanner">Não</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { $pwa } = useNuxtApp()
const deferredPrompt = ref(null)
const showBanner = ref(false)

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

const onBeforeInstall = event => {
  event.preventDefault()
  deferredPrompt.value = event
  showBanner.value = !isStandalone()
}

const onInstalled = () => {
  showBanner.value = false
  deferredPrompt.value = null
}

onMounted(() => {
  window.addEventListener('beforeinstallprompt', onBeforeInstall)
  window.addEventListener('appinstalled', onInstalled)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  window.removeEventListener('appinstalled', onInstalled)
})

const installApp = async () => {
  if (!deferredPrompt.value) return
  deferredPrompt.value.prompt()
  const { outcome } = await deferredPrompt.value.userChoice
  if (outcome === 'accepted') showBanner.value = false
  deferredPrompt.value = null
}

const closeBanner = () => store.setInstallButton(false)
</script>
