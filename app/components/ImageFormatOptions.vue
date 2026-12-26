<template>
  <div class="flex flex-col gap-2">
    <OptionButton
      v-for="format in IMAGE_FORMATS"
      :key="format.id"
      :name="`Imagem para ${format.name}`"
      :hint="format.hint"
      @click.prevent="emit('select', format.id)"
    >
      <!-- Desenho do formato, na proporção da imagem -->
      <span class="flex h-12 w-9 shrink-0 items-center justify-center" aria-hidden="true">
        <span
          class="block rounded-sm border-2 border-current opacity-70"
          :style="{ height: '100%', aspectRatio: `1080 / ${format.height}` }"
        />
      </span>
    </OptionButton>
  </div>
</template>

<script setup>
import { IMAGE_FORMATS } from '~/composables/useVerseImage'

const emit = defineEmits(['select'])
</script>
