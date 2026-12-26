<template>
  <div class="relative">
    <select :value="value" class="settings-field" :aria-label="label" @change="emit('change', $event.target.value)">
      <option v-for="option in options" :key="option.value" :value="option.value" :style="option.style">{{ option.name }}</option>
    </select>
    <AppIcon name="chevron-up-down" class="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 opacity-70" />
  </div>
</template>

<script setup>
defineProps({
  value: { type: [String, Number], default: '' },
  /** [{ value, name, style? }] */
  options: { type: Array, required: true },
  label: { type: String, required: true }
})
const emit = defineEmits(['change'])
</script>
