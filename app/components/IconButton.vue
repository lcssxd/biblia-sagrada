<template>
  <component :is="to ? NuxtLink : 'button'" :to="to || undefined" class="icon-btn" :title="title" :aria-label="label || title">
    <AppIcon :name="icon" :class="large ? 'size-6' : 'size-5'" />
  </component>
</template>

<script setup>
/** Botão (ou link, com "to") só com ícone; o nome aparece ao pousar o mouse e no leitor de tela */
import { NuxtLink } from '#components'

defineProps({
  icon: { type: String, required: true },
  title: { type: String, required: true },
  /** Nome para leitores de tela, se precisar ser mais completo que o título */
  label: { type: String, default: '' },
  to: { type: String, default: '' },
  large: { type: Boolean, default: false }
})
</script>
