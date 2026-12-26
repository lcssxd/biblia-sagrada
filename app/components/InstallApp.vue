<template>
  <Transition name="fade">
    <AppBanner
      v-if="store.installAppButton && showBanner && !$pwa?.needRefresh"
      icon="install"
      confirm="Sim"
      dismiss="Não"
      @confirm="installApp"
      @dismiss="closeBanner"
    >Deseja instalar o aplicativo <strong>Sagrada Escritura</strong>?</AppBanner>
  </Transition>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const { $pwa } = useNuxtApp()
const toast = useToast()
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
  // No Android o botão baixa o APK: não depende de o navegador oferecer a instalação
  if (offersAndroidApp()) showBanner.value = !isStandalone()
  window.addEventListener('beforeinstallprompt', onBeforeInstall)
  window.addEventListener('appinstalled', onInstalled)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstall)
  window.removeEventListener('appinstalled', onInstalled)
})

const installApp = async () => {
  if (offersAndroidApp()) {
    window.location.href = ANDROID_APK_URL
    showBanner.value = false
    toast.success('Baixando o app. Quando terminar, abra o arquivo para instalar')
    return
  }
  if (!deferredPrompt.value) return
  deferredPrompt.value.prompt()
  const { outcome } = await deferredPrompt.value.userChoice
  if (outcome === 'accepted') showBanner.value = false
  deferredPrompt.value = null
}

const closeBanner = () => store.setInstallButton(false)
</script>
