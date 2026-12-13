<template>
  <Transition name="fade">
    <div v-if="$pwa?.needRefresh" class="banner w-full" role="alert">
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <AppIcon name="arrow-path" class="size-6 text-color" />
          <p class="text-color">Uma <strong>nova versão</strong> está disponível.</p>
        </div>
        <div class="flex gap-3">
          <button class="banner-btn-primary" :disabled="updating" @click.prevent="update">
            {{ updating ? 'Atualizando…' : 'Atualizar' }}
          </button>
          <button class="banner-btn-secondary" @click.prevent="$pwa.cancelPrompt()">Depois</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
const { $pwa } = useNuxtApp()
const updating = ref(false)

const update = async () => {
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
