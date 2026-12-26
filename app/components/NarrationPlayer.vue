<template>
  <div v-if="narration.active.value" class="player-bar" role="toolbar" aria-label="Controles da narração">
    <button class="max-w-full truncate px-2 pt-1 font-semibold" title="Ir para o versículo narrado" @click.prevent="narration.show()">{{ narration.label.value }}</button>
    <div class="flex items-center justify-center gap-2">
      <IconButton v-if="!narration.following.value" icon="book-open" class="text-sky-600 dark:text-sky-300 old:text-sky-800" title="Voltar para onde está narrando" @click.prevent="narration.show()" />
      <IconButton icon="skip-previous" title="Versículo anterior" @click.prevent="narration.previous()" />
      <IconButton :icon="narration.playing.value ? 'pause' : 'play'" large :title="narration.playing.value ? 'Pausar' : 'Continuar'" :label="narration.playing.value ? 'Pausar narração' : 'Continuar narração'" @click.prevent="narration.playing.value ? narration.pause() : narration.resume()" />
      <IconButton icon="skip-next" title="Próximo versículo" @click.prevent="narration.next()" />
      <IconButton icon="stop" large title="Parar" label="Parar narração" @click.prevent="narration.stop()" />
      <IconButton icon="cog-8-tooth" title="Voz e velocidade" label="Opções da narração" @click.prevent="optionsOpen = true" />
    </div>
  </div>

  <BottomSheet :open="optionsOpen" title="Narração" @close="optionsOpen = false">
    <NarrationOptions />
  </BottomSheet>
</template>

<script setup>
/** Controles da narração: aparecem em todas as páginas enquanto ela estiver ativa */
const narration = useNarration()
const optionsOpen = ref(false)
</script>
