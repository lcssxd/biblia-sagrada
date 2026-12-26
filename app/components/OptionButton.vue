<template>
  <button class="option-btn">
    <slot><AppIcon :name="icon" class="size-6 shrink-0" /></slot>
    <span class="min-w-0 text-left">
      <span class="block font-semibold">{{ name }}</span>
      <span v-if="hint" class="block text-sm text-muted">{{ hint }}</span>
    </span>
  </button>
</template>

<script setup>
/** Opção de um painel: ícone (ou desenho, no slot), nome e explicação */
defineProps({
  name: { type: String, required: true },
  hint: { type: String, default: '' },
  icon: { type: String, default: '' }
})
</script>
