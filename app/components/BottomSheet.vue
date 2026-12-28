<template>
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
            <IconButton icon="x-mark" title="Fechar" @click.prevent="close" />
          </div>
          <div class="max-h-[70dvh] overflow-y-auto px-4 pb-4">
            <slot />
          </div>
          <!-- Botões que não rolam com o conteúdo -->
          <div v-if="$slots.footer" class="px-4 pt-1 pb-4">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
/** Dentro de .app para herdar fonte e tamanho escolhidos */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' }
})
const emit = defineEmits(['close'])

const panel = ref(null)
const titleId = useId()
let previousFocus = null

const close = () => emit('close')

// O "voltar" do celular fecha o painel, sem sair da página. Ao voltar, o histórico
// já está no destino quando o roteador pergunta; ao abrir um link, ainda não
const router = useRouter()
let removeGuard = null
const watchBack = () => {
  removeGuard = router.beforeEach((to, from) => {
    if (to.fullPath === from.fullPath || window.history.state?.current !== to.fullPath) return
    close()
    return false
  })
}
const unwatchBack = () => {
  removeGuard?.()
  removeGuard = null
}

const onKey = event => {
  if (event.key === 'Escape') close()
}

watch(() => props.open, async open => {
  if (open) {
    previousFocus = document.activeElement
    window.addEventListener('keydown', onKey)
    watchBack()
    await nextTick()
    panel.value?.focus()
  } else {
    window.removeEventListener('keydown', onKey)
    unwatchBack()
    previousFocus?.focus?.()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  unwatchBack()
})
</script>
