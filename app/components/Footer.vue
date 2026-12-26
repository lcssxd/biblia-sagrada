<template>
  <nav class="footer" :style="{ gridTemplateColumns: `repeat(${menu.length}, minmax(0, 1fr))` }">
    <button
      v-for="item in menu"
      :key="item.link"
      class="footer-btn"
      :class="{ 'footer-btn-active': isActive(item.link) }"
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
const router = useRouter()
const { findBook } = useBooks()

const menu = [
  { name: 'Início', link: '/', icon: 'home' },
  { name: 'Procurar', link: '/search', icon: 'magnifying-glass' },
  { name: 'Bíblia', link: '/bible', icon: 'book-open' },
  { name: 'Salvos', link: '/favorite', icon: 'bookmark' },
  { name: 'Configurações', link: '/settings', icon: 'cog-8-tooth' }
]

const inBible = computed(() => route.path === '/bible' || route.path.startsWith('/bible/'))

// Páginas abertas a partir de um item do menu
const isUnder = link => route.path === link || route.path.startsWith(`${link}/`)

const isActive = link => {
  if (link === '/bible') return inBible.value
  if (link === '/') return route.path === '/' || isUnder('/library')
  if (link === '/settings') return isUnder('/settings') || isUnder('/about')
  return isUnder(link)
}

const navigate = link => {
  if (link !== '/bible') return navigateTo(link)

  // Fora da Bíblia: volta para a última passagem lida
  if (!inBible.value) return navigateTo(bibleUrl(findBook(store.book?.book_number), store.chapter))

  // Dentro dela: sobe um nível (versículos → capítulos → livros)
  const parts = [].concat(route.params.path || []).filter(Boolean)
  if (!parts.length) return
  const parent = parts.length >= 2 ? `/bible/${parts[0]}` : '/bible'
  if (window.history.state?.back === parent) router.back()
  else navigateTo(parent)
}
</script>
