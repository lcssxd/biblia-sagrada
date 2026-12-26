<template>
  <!-- Faixa de opções numa linha só: rola com o dedo, a roda, arrastando ou pelas setas (mouse) -->
  <div class="relative shrink-0 border-b border-gray-200 text-sm dark:border-gray-600 old:border-brown-200">
    <nav
      ref="bar"
      class="chip-bar"
      :class="{ 'chip-bar-left': canLeft, 'chip-bar-right': canRight }"
      :aria-label="label"
      @wheel="onWheel"
      @scroll.passive="updateEdges"
      @pointerdown="onPointerDown"
      @click.capture="onClickCapture"
      @dragstart.prevent
    >
      <button
        v-for="(name, index) in names"
        :key="name"
        class="chip shrink-0 whitespace-nowrap"
        :class="{ 'chip-active': active === index }"
        :aria-current="active === index ? 'true' : undefined"
        @click.prevent="emit('select', index)"
      >{{ name }}</button>
    </nav>
    <button v-if="canLeft" class="chip-arrow text-color left-1" title="Opções anteriores" aria-label="Opções anteriores" @click.prevent="step(-1)">
      <AppIcon name="chevron-left" class="size-5" />
    </button>
    <button v-if="canRight" class="chip-arrow text-color right-1" title="Mais opções" aria-label="Mais opções" @click.prevent="step(1)">
      <AppIcon name="chevron-right" class="size-5" />
    </button>
  </div>
</template>

<script setup>
const props = defineProps({
  names: { type: Array, required: true },
  active: { type: Number, default: 0 },
  label: { type: String, default: undefined }
})
const emit = defineEmits(['select'])

const bar = ref(null)
const canLeft = ref(false)
const canRight = ref(false)

const updateEdges = () => {
  const el = bar.value
  if (!el) return
  canLeft.value = el.scrollLeft > 2
  canRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
}

/** Mantém a opção atual visível */
const centerActive = () => {
  const el = bar.value
  const chip = el?.children[props.active]
  if (chip) el.scrollLeft = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2
  updateEdges()
}

const step = direction => bar.value.scrollBy({ left: direction * bar.value.clientWidth * 0.7, behavior: 'smooth' })

// Mouse comum só rola na vertical: na faixa, vira horizontal
const onWheel = event => {
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
  event.preventDefault()
  bar.value.scrollLeft += event.deltaY
}

// Arrastar com o mouse (no toque o navegador já rola sozinho)
let drag = null
let dragged = false

const onPointerMove = event => {
  const distance = event.clientX - drag.x
  if (!dragged && Math.abs(distance) < 5) return
  dragged = true
  bar.value.scrollLeft = drag.left - distance
}

const stopDrag = () => {
  drag = null
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', stopDrag)
  window.removeEventListener('pointercancel', stopDrag)
}

const onPointerDown = event => {
  dragged = false
  if (event.pointerType !== 'mouse' || event.button !== 0) return
  drag = { x: event.clientX, left: bar.value.scrollLeft }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', stopDrag)
  window.addEventListener('pointercancel', stopDrag)
}

// Soltar depois de arrastar não escolhe a opção sob o mouse
const onClickCapture = event => {
  if (!dragged) return
  dragged = false
  event.preventDefault()
  event.stopPropagation()
}

watch([() => props.active, () => props.names], () => nextTick(centerActive))

let observer
onMounted(() => {
  centerActive()
  observer = new ResizeObserver(updateEdges)
  observer.observe(bar.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  stopDrag()
})
</script>
