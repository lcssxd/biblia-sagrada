<template>
  <div class="banner w-full max-w-full">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div class="flex min-w-0 flex-1 basis-48 items-center gap-3">
        <AppIcon :name="icon" class="size-6 min-w-6 text-color" />
        <p class="text-color"><slot /></p>
      </div>
      <div class="ml-auto flex shrink-0 gap-3">
        <button class="banner-btn-primary" :disabled="busy" @click.prevent="emit('confirm')">{{ confirm }}</button>
        <button class="banner-btn-secondary" @click.prevent="emit('dismiss')">{{ dismiss }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
/** Aviso acima do menu: texto no slot e dois botões */
defineProps({
  icon: { type: String, required: true },
  confirm: { type: String, required: true },
  dismiss: { type: String, required: true },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['confirm', 'dismiss'])
</script>
