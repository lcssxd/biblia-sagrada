<template>
  <div class="relative shrink-0 text-color">
    <span class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
      <AppIcon name="magnifying-glass" class="size-5" />
    </span>
    <input
      v-model="query"
      type="search"
      class="input-field"
      :placeholder="placeholder"
      :aria-label="label || placeholder"
      autocomplete="off"
      v-bind="$attrs"
    >
  </div>
</template>

<script setup>
// Atributos e eventos extras (enterkeyhint, keydown…) vão para o campo
defineOptions({ inheritAttrs: false })
defineProps({
  placeholder: { type: String, default: '' },
  label: { type: String, default: '' }
})
const query = defineModel({ type: String, default: '' })
</script>
