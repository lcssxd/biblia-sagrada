<template>
  <div class="header flex items-center justify-between gap-2">
    <component
      :is="back ? NuxtLink : 'button'"
      v-if="back || canGoBack"
      :to="back || undefined"
      class="flex min-w-0 cursor-pointer items-center space-x-2 outline-hidden"
      @click="onBack"
    >
      <AppIcon name="arrow-long-left" class="size-5" />
      <h1 class="truncate">{{ title }}</h1>
    </component>
    <h1 v-else class="min-w-0 truncate">{{ title }}</h1>
    <slot />
  </div>
</template>

<script setup>
/** Título à esquerda (com seta, se a página tem para onde voltar); ações à direita, no slot */
import { NuxtLink } from '#components'

const props = defineProps({
  title: { type: String, required: true },
  /** Endereço para onde a seta leva */
  back: { type: String, default: '' },
  /** Mostra a seta e deixa a página decidir (evento "back") */
  canGoBack: { type: Boolean, default: false }
})
const emit = defineEmits(['back'])

const onBack = () => {
  if (!props.back) emit('back')
}
</script>
