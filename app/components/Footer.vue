<template>
  <nav class="footer" :style="{ gridTemplateColumns: `repeat(${menu.length}, minmax(0, 1fr))` }">
    <button
      v-for="item in menu"
      :key="item.link"
      class="footer-btn"
      :class="{ 'footer-btn-active': item.link === route.path }"
      :aria-label="item.name"
      :title="item.name"
      @click.prevent="navigate(item.link)"
    >
      <AppIcon :name="item.icon" class="size-7" />
    </button>
  </nav>
</template>

<script setup>
import { useBibleStore } from '~/stores/bible'

const store = useBibleStore()
const route = useRoute()

const menu = [
  { name: 'Início', link: '/', icon: 'home' },
  { name: 'Procurar', link: '/search', icon: 'magnifying-glass' },
  { name: 'Bíblia', link: '/bible', icon: 'book-open' },
  { name: 'Favoritos', link: '/favorite', icon: 'bookmark' },
  { name: 'Configurações', link: '/settings', icon: 'cog-8-tooth' }
]

const navigate = link => {
  // Tocar em "Bíblia" estando nela volta um nível (capítulo → livro → lista)
  if (route.path === '/bible' && link === '/bible') {
    if (store.book && store.chapter) store.setChapter(null)
    else if (store.book) store.setBook(null)
    return
  }
  navigateTo(link)
}
</script>
