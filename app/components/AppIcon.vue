<template>
  <span class="inline-flex shrink-0 [&>svg]:size-full" aria-hidden="true" v-html="svg" />
</template>

<script setup>
const icons = import.meta.glob('~/assets/icons/*.svg', { query: '?raw', import: 'default', eager: true })

const props = defineProps({
  name: { type: String, required: true }
})

const svg = computed(() => {
  const entry = Object.entries(icons).find(([path]) => path.endsWith(`/${props.name}.svg`))
  return entry ? entry[1] : ''
})
</script>
