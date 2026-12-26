<template>
  <div
    class="grid"
    :class="plain ? 'gap-1' : 'action-bar'"
    :style="{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }"
    role="toolbar"
    :aria-label="label"
  >
    <button
      v-for="action in actions"
      :key="action.id"
      :class="plain ? 'action-plain' : 'action-bar-btn'"
      :title="action.title || action.name"
      @click.prevent="emit('select', action.id)"
    >
      <AppIcon :name="action.icon" :class="plain ? 'size-6' : 'size-5'" />
      <span :class="plain ? 'block max-w-full truncate text-xs' : 'action-bar-label'">{{ action.name }}</span>
    </button>
  </div>
</template>

<script setup>
/** Ações com ícone e nome, lado a lado: em barra flutuante ou, com "plain", sem fundo */
defineProps({
  /** [{ id, name, icon, title? }] */
  actions: { type: Array, required: true },
  label: { type: String, required: true },
  plain: { type: Boolean, default: false }
})
const emit = defineEmits(['select'])
</script>
