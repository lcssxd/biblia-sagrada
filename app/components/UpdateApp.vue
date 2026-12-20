<template>
  <Transition name="fade">
    <div v-if="visible" class="banner w-full max-w-full" role="alert">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex min-w-0 flex-1 basis-48 items-center gap-3">
          <AppIcon name="arrow-path" class="size-6 text-color" />
          <p class="text-color">Uma <strong>nova versão</strong> está disponível.</p>
        </div>
        <div class="ml-auto flex shrink-0 gap-3">
          <button class="banner-btn-primary" :disabled="updating" @click.prevent="update">
            {{ updating ? 'Atualizando…' : 'Atualizar' }}
          </button>
          <button class="banner-btn-secondary" @click.prevent="dismiss">Depois</button>
        </div>
      </div>
    </div>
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
