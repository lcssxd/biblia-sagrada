<template>
  <!-- O aviso neutro (info, ex.: "Você já está na versão mais recente") segue as cores do tema -->
  <div class="pointer-events-none fixed top-3 right-3 z-[100] flex flex-col items-end gap-2">
    <TransitionGroup name="toast">
      <button
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex items-center gap-2 rounded-lg px-4 py-2 text-base text-white shadow-lg"
        :class="{
          'bg-green-600': toast.type === 'success',
          'bg-red-600': toast.type === 'error',
          'bg-gray-700 dark:bg-gray-600 old:bg-brown-800 old:text-brown-50': toast.type === 'info'
        }"
        @click="remove(toast.id)"
      >
        <AppIcon :name="toast.type === 'error' ? 'x-mark' : 'check'" class="size-5" />
        <span>{{ toast.message }}</span>
      </button>
    </TransitionGroup>
  </div>
</template>

<script setup>
const { toasts, remove } = useToast()
</script>
