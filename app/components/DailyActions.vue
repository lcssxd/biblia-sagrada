<template>
  <div class="grid grid-cols-4 gap-1" role="toolbar" aria-label="Ações do versículo do dia">
    <button v-for="action in actions" :key="action.id" class="daily-action" :title="action.title" @click.prevent="emit('select', action.id)">
      <AppIcon :name="action.icon" class="size-6" /><span class="block max-w-full truncate text-xs">{{ action.name }}</span>
    </button>
  </div>
</template>

<script setup>
const emit = defineEmits(['select'])

const actions = [
  { id: 'share', name: 'Compartilhar', title: 'Compartilhar', icon: 'share' },
  { id: 'chapter', name: 'Ler capítulo', title: 'Ler capítulo inteiro', icon: 'book-open' },
  { id: 'image', name: 'Imagem', title: 'Criar imagem', icon: 'photo' },
  { id: 'more', name: 'Mais', title: 'Mais opções', icon: 'ellipsis' }
]
</script>
