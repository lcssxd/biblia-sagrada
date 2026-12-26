<template>
  <div v-if="grid" class="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-3">
    <button v-for="book in books" :key="book.book_number" class="btn-tile" @click.prevent="emit('select', book)">{{ book.name }}</button>
  </div>
  <div v-else class="divider-y">
    <button
      v-for="book in books"
      :key="book.book_number"
      class="flex items-center justify-between p-2 text-left outline-hidden select-none"
      @click.prevent="emit('select', book)"
    >
      <span>{{ book.name }}</span>
      <span v-if="showTestament" class="text-sm text-muted">{{ book.book_number <= 460 ? 'Antigo' : 'Novo' }} Testamento</span>
    </button>
  </div>
</template>

<script setup>
defineProps({
  books: { type: Array, required: true },
  grid: { type: Boolean, default: false },
  showTestament: { type: Boolean, default: false }
})
const emit = defineEmits(['select'])
</script>
