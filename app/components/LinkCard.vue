<template>
  <NuxtLink :to="to" class="link-card">
    <span class="min-w-0">
      <span v-if="overline" class="block text-sm text-muted">{{ overline }}</span>
      <span class="block font-semibold" :class="{ truncate: overline }">{{ title }}</span>
      <span v-if="detail" class="block text-sm text-muted">{{ detail }}</span>
    </span>
    <AppIcon name="arrow-right" class="size-5 shrink-0" />
  </NuxtLink>
</template>

<script setup>
defineProps({
  to: { type: String, required: true },
  title: { type: String, required: true },
  /** Texto pequeno acima do título */
  overline: { type: String, default: '' },
  /** Texto pequeno abaixo do título */
  detail: { type: String, default: '' }
})
</script>
