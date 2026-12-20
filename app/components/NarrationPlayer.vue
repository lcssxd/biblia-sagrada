<template>
  <!-- Controles da narração: aparecem em todas as páginas enquanto ela estiver ativa -->
  <div v-if="narration.active.value" class="player-bar" role="toolbar" aria-label="Controles da narração">
    <button class="max-w-full truncate px-2 pt-1 font-semibold" title="Ir para o versículo narrado" @click.prevent="narration.show()">{{ narration.label.value }}</button>
    <div class="flex items-center justify-center gap-2">
      <button
        v-if="!narration.following.value"
        class="icon-btn text-sky-600 dark:text-sky-300 old:text-sky-800"
        title="Voltar para onde está narrando"
        aria-label="Voltar para onde está narrando"
        @click.prevent="narration.show()"
      >
        <AppIcon name="book-open" class="size-5" />
      </button>
      <button class="icon-btn" title="Versículo anterior" aria-label="Versículo anterior" @click.prevent="narration.previous()">
        <AppIcon name="skip-previous" class="size-5" />
      </button>
      <button
        class="icon-btn"
        :title="narration.playing.value ? 'Pausar' : 'Continuar'"
        :aria-label="narration.playing.value ? 'Pausar narração' : 'Continuar narração'"
        @click.prevent="narration.playing.value ? narration.pause() : narration.resume()"
      ><AppIcon :name="narration.playing.value ? 'pause' : 'play'" class="size-6" /></button>
      <button class="icon-btn" title="Próximo versículo" aria-label="Próximo versículo" @click.prevent="narration.next()">
        <AppIcon name="skip-next" class="size-5" />
      </button>
      <button class="icon-btn" title="Parar" aria-label="Parar narração" @click.prevent="narration.stop()">
        <AppIcon name="stop" class="size-6" />
      </button>
      <button class="icon-btn" title="Voz e velocidade" aria-label="Opções da narração" @click.prevent="optionsOpen = true">
        <AppIcon name="cog-8-tooth" class="size-5" />
      </button>
    </div>
  </div>

  <BottomSheet :open="optionsOpen" title="Narração" @close="optionsOpen = false">
    <NarrationOptions />
  </BottomSheet>
</template>

<script setup>
const narration = useNarration()
const optionsOpen = ref(false)
</script>
