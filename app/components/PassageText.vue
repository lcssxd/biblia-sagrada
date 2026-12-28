<template>
  <p :style="{ lineHeight: store.lineHeightValue }">
    <template v-for="item in verses" :key="item.verse">
      <span v-if="verses.length > 1" class="superscript">{{ item.verse }}</span>
      {{ ' ' }}<span v-html="verseToHtml(item.text)" />{{ ' ' }}
    </template>
  </p>
</template>

<script setup>
/** Versículos em texto corrido, com o número quando há mais de um */
import { useBibleStore } from '~/stores/bible'

defineProps({
  verses: { type: Array, required: true }
})
const store = useBibleStore()
</script>
