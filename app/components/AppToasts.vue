<template>
  <div class="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[100] flex flex-col items-center gap-2 sm:items-end">
    <TransitionGroup name="toast">
      <button
        v-for="toast in toasts"
        :key="toast.id"
        class="pointer-events-auto flex max-w-full items-center gap-3 rounded-lg px-4 py-2.5 text-left text-base leading-snug text-white shadow-lg sm:max-w-sm"
        :class="{
          'bg-green-600': toast.type === 'success',
          'bg-red-600': toast.type === 'error',
          'bg-gray-700 dark:bg-gray-600 old:bg-brown-800 old:text-brown-50': toast.type === 'info'
        }"
        @click="remove(toast.id)"
      >
        <AppIcon :name="toast.type === 'error' ? 'x-mark' : 'check'" class="size-5 shrink-0" />
        <span class="min-w-0 wrap-anywhere">{{ toast.message }}</span>
      </button>
    </TransitionGroup>
  </div>
</template>

<script setup>
/** Centralizado no celular, com a mesma margem dos dois lados; no canto direito em telas largas.
 * O aviso neutro (info, ex.: "Você já está na versão mais recente") segue as cores do tema */
const { toasts, remove } = useToast()
</script>
