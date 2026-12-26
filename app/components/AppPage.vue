<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header :title="title" :back="back" :can-go-back="canGoBack" @back="emit('back')">
      <slot name="actions" />
    </Header>
    <slot />
  </div>
</template>

<script setup>
/** Estrutura de toda página: cabeçalho fixo e conteúdo abaixo */
defineProps({
  title: { type: String, required: true },
  back: { type: String, default: '' },
  canGoBack: { type: Boolean, default: false }
})
const emit = defineEmits(['back'])
</script>
