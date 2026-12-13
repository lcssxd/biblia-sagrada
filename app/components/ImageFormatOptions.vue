<template>
  <div class="flex flex-col gap-2">
    <button
      v-for="format in IMAGE_FORMATS"
      :key="format.id"
      class="share-option"
      @click.prevent="emit('select', format.id)"
    >
      <!-- Desenho do formato, na proporção da imagem -->
      <span class="flex h-12 w-9 shrink-0 items-center justify-center" aria-hidden="true">
        <span
          class="block rounded-sm border-2 border-current opacity-70"
          :style="{ height: '100%', aspectRatio: `1080 / ${format.height}` }"
        />
      </span>
      <span class="min-w-0 text-left">
        <span class="block font-semibold">Imagem para {{ format.name }}</span>
        <span class="block text-sm text-muted">{{ format.hint }}</span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { IMAGE_FORMATS } from '~/composables/useVerseImage'

const emit = defineEmits(['select'])
</script>
