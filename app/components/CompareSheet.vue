<template>
  <BottomSheet :open="open" :title="`Comparar ${label}`" @close="emit('close')">
    <p v-if="loading" class="py-6 text-center text-muted">Carregando versões…</p>
    <div v-else class="divider-y">
      <div v-for="row in rows" :key="row.version" class="py-3">
        <p class="mb-1 text-sm font-semibold select-none">
          {{ row.version }} <span class="font-normal text-muted">— {{ row.description }}</span>
        </p>
        <p v-if="row.verses.length" :style="{ lineHeight: store.lineHeightValue }">
          <template v-for="verseItem in row.verses" :key="verseItem.verse">
            <span v-if="row.verses.length > 1" class="superscript">{{ verseItem.verse }}</span>
            {{ ' ' }}<span v-html="verseToHtml(verseItem.text)" />{{ ' ' }}
          </template>
        </p>
        <p v-else class="text-muted">Não disponível nesta versão.</p>
      </div>
    </div>
  </BottomSheet>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const props = defineProps({
  open: { type: Boolean, default: false },
  label: { type: String, default: '' },
  bookNumber: { type: Number, default: 0 },
  chapter: { type: Number, default: 0 },
  /** Números dos versículos */
  verses: { type: Array, default: () => [] }
})
const emit = defineEmits(['close'])

const store = useBibleStore()
const { db } = useBooks()
const rows = shallowRef([])
const loading = ref(false)

watch(() => props.open, async open => {
  if (!open) return
  const { bookNumber, chapter } = props
  const numbers = new Set(props.verses)
  loading.value = true
  // Versão atual primeiro
  const versions = [...db.versions].sort((a, b) => Number(b.abbrev === store.version) - Number(a.abbrev === store.version))
  rows.value = await Promise.all(versions.map(async info => {
    const row = { version: info.abbrev, description: info.description, verses: [] }
    try {
      const list = await loadChapter(info.abbrev, bookNumber, chapter)
      row.verses = list.filter(v => numbers.has(v.verse) && v.text !== '')
    } catch { /* fica como "não disponível" */ }
    return row
  }))
  loading.value = false
})
</script>
