<template>
  <!-- Dentro de .app para herdar fonte e tamanho escolhidos -->
  <Teleport to=".app">
    <Transition name="sheet">
      <div v-if="open" class="sheet-backdrop" @click.self="close">
        <div
          ref="panel"
          class="sheet"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <div class="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
            <h2 :id="titleId" class="min-w-0 truncate font-semibold select-none">{{ title }}</h2>
            <button class="icon-btn" title="Fechar" aria-label="Fechar" @click.prevent="close">
              <AppIcon name="x-mark" class="size-5" />
            </button>
          </div>
          <div class="max-h-[70dvh] overflow-y-auto px-4 pb-4">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' }
})
const emit = defineEmits(['close'])

const panel = ref(null)
const titleId = useId()
let previousFocus = null

const close = () => emit('close')
const onKey = event => {
  if (event.key === 'Escape') close()
}

watch(() => props.open, async open => {
  if (open) {
    previousFocus = document.activeElement
    window.addEventListener('keydown', onKey)
    await nextTick()
    panel.value?.focus()
  } else {
    window.removeEventListener('keydown', onKey)
    previousFocus?.focus?.()
  }
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
