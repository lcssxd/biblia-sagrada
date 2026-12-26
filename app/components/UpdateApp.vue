<template>
  <Transition name="fade">
    <AppBanner
      v-if="visible"
      role="alert"
      icon="arrow-path"
      :confirm="updating ? 'Atualizando…' : 'Atualizar'"
      dismiss="Depois"
      :busy="updating"
      @confirm="update"
      @dismiss="dismiss"
    >Uma <strong>nova versão</strong> está disponível.</AppBanner>
  </Transition>
</template>

<script setup>
const { $pwa } = useNuxtApp()
const nativeUpdate = useNativeUpdate()
const updating = ref(false)

const visible = computed(() =>
  isNative ? nativeUpdate.available.value && !nativeUpdate.dismissed.value : $pwa?.needRefresh
)

const dismiss = () => {
  if (isNative) nativeUpdate.dismissed.value = true
  else $pwa.cancelPrompt()
}

const update = async () => {
  if (isNative) {
    nativeUpdate.download()
    return dismiss()
  }
  updating.value = true
  try {
    // Ativa o novo service worker e recarrega a página com a versão nova
    await $pwa.updateServiceWorker(true)
  } finally {
    // Garante o recarregamento mesmo se o SW não disparar o reload
    setTimeout(() => window.location.reload(), 1500)
  }
}
</script>
