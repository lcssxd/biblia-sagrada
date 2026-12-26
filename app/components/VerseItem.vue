<template>
  <div class="p-2">
    <div class="flex items-center justify-between gap-2 select-none">
      <span class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 font-semibold" @click="open">
        <slot name="marker" />
        <span class="truncate">{{ referenceName(verse.book_number, verse.chapter, verse.verse) }}</span>
      </span>
      <div v-if="$slots.actions" class="flex items-center gap-1"><slot name="actions" /></div>
    </div>
    <button class="w-full text-left outline-hidden select-none" @click.prevent="open">
      <span v-html="verseToHtml(verse.text, highlight)" />
    </button>
    <slot />
  </div>
</template>

<script setup>
/** Versículo em lista (busca, salvos): referência, texto e, nos slots, ações e complementos */
const props = defineProps({
  verse: { type: Object, required: true },
  highlight: { type: String, default: '' }
})
const { findBook, referenceName } = useBooks()

const open = () => {
  const { book_number, chapter, verse } = props.verse
  navigateTo(bibleUrl(findBook(book_number), chapter, verse))
}
</script>
