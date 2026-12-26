<template>
  <span
    role="button"
    tabindex="0"
    title="Ver anotação"
    aria-label="Ver anotação"
    @click.stop.prevent="emit('open')"
    @keydown.enter.space.stop.prevent="emit('open')"
  ><AppIcon name="chat" class="note-icon" /></span>
</template>

<script setup>
/** Dentro do versículo, que já é um botão: por isso não usa <button> */
const emit = defineEmits(['open'])
</script>
