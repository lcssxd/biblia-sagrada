<template>
  <div class="flex h-full flex-col items-center justify-center space-y-4 px-6 text-center text-color select-none">
    <AppIcon :name="icon" class="size-16" />
    <p>{{ text }}</p>
    <p v-if="$slots.default" class="text-sm text-muted"><slot /></p>
  </div>
</template>

<script setup>
/** Tela sem conteúdo: ícone, frase e, no slot, uma explicação */
defineProps({
  icon: { type: String, required: true },
  text: { type: String, required: true }
})
</script>
