<template>
  <span class="block text-left">
    <template v-for="item in verses" :key="item.verse">
      <span v-if="verses.length > 1" class="superscript">{{ item.verse }}</span>
      <span v-html="verseToHtml(item.text)" />{{ ' ' }}
    </template>
  </span>
</template>

<script setup>
defineProps({ verses: { type: Array, required: true } })
</script>
