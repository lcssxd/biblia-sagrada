<template>
  <div class="flex items-center justify-between">
    <button
      class="btn-prev-next pointer-events-auto"
      :disabled="!previous"
      :title="previous"
      :aria-label="previous ? `Anterior: ${previous}` : 'Não há anterior'"
      @click.prevent="emit('previous')"
    ><AppIcon name="chevron-left" class="size-5" /></button>
    <slot />
    <button
      class="btn-prev-next pointer-events-auto"
      :disabled="!next"
      :title="next"
      :aria-label="next ? `Próximo: ${next}` : 'Não há próximo'"
      @click.prevent="emit('next')"
    ><AppIcon name="chevron-right" class="size-5" /></button>
  </div>
</template>

<script setup>
/** Setas de anterior e próximo; no slot, o que fica entre elas */
defineProps({
  /** Nome do que vem antes e depois; vazio desabilita a seta */
  previous: { type: String, default: undefined },
  next: { type: String, default: undefined }
})
const emit = defineEmits(['previous', 'next'])
</script>
