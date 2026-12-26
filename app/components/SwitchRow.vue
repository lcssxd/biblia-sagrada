<template>
  <div class="flex items-center justify-between gap-4 p-2 select-none">
    <span :id="labelId">
      {{ label }}
      <span v-if="hint" class="block text-sm text-muted">{{ hint }}</span>
    </span>
    <button
      class="switch"
      role="switch"
      :aria-labelledby="labelId"
      :aria-checked="checked"
      :disabled="disabled"
      @click.prevent="emit('toggle')"
    ><span class="switch-thumb" /></button>
  </div>
</template>

<script setup>
defineProps({
  label: { type: String, required: true },
  hint: { type: String, default: '' },
  checked: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['toggle'])
const labelId = useId()
</script>
