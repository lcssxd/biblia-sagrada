<template>
  <div class="flex h-full flex-col overflow-hidden">
    <Header>
      <NuxtLink to="/settings" class="flex w-fit cursor-pointer items-center space-x-2 outline-hidden">
        <AppIcon name="arrow-long-left" class="size-5" />
        <h1>Sobre</h1>
      </NuxtLink>
    </Header>
    <div class="min-h-0 flex-1 overflow-y-auto pb-24">
      <section class="flex flex-col">
        <h2 class="title">Versão</h2>
        <span class="p-2 select-none">{{ appVersion }}</span>
      </section>

      <section class="flex flex-col">
        <h2 class="title">Novidades da versão {{ appVersion }}</h2>
        <ul class="divider-y">
          <li v-for="item in changelog" :key="item" class="p-2 select-none">{{ item }}</li>
        </ul>
      </section>

      <section class="flex flex-col">
        <h2 class="title">Traduções</h2>
        <div class="divider-y">
          <span v-for="item in db.versions" :key="item.abbrev" class="p-2 select-none">
            <strong>{{ item.abbrev }}</strong> — {{ item.description }}
          </span>
        </div>
      </section>

      <section class="flex flex-col">
        <h2 class="title">Tecnologias</h2>
        <div class="divider-y">
          <span v-for="item in technologies" :key="item" class="p-2 select-none">{{ item }}</span>
        </div>
      </section>

      <section v-for="link in links" :key="link.title" class="flex flex-col">
        <h2 class="title">{{ link.title }}</h2>
        <a
          :href="link.url"
          class="flex w-fit items-center space-x-1 p-2 outline-hidden select-none"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>{{ link.name }}</span>
          <AppIcon name="new-window" class="size-3" />
        </a>
      </section>
    </div>
  </div>
</template>

<script setup>
const { db } = useBooks()
const appVersion = useRuntimeConfig().public.appVersion

const changelog = [
  'Cada passagem tem seu próprio endereço (ex.: /bible/joao/3/16), pronto para compartilhar',
  'Arraste para os lados para trocar de capítulo',
  '"Continuar lendo" na tela inicial',
  'Marque versículos com cores e escreva anotações (aba "Marcações" nos Favoritos)',
  'Compare um versículo nas cinco versões',
  'Ouça o capítulo em voz alta',
  'Compartilhe o versículo do dia como imagem',
  'Baixe as versões para ler sem internet',
  'Tema automático, que acompanha o celular',
  'Texto corrido, texto justificado e espaçamento entre linhas',
  'Abertura mais rápida: cada livro é baixado só quando é lido',
  'Livros em lista ou em grade',
  'Melhor navegação pelo teclado e mais contraste nos textos secundários'
]

const technologies = ['Nuxt 4', 'Vue 3', 'Pinia', 'Tailwind CSS 4', 'Vite PWA']

const links = [
  { title: 'Repositório', name: 'GitHub', url: 'https://github.com/lcssxd/biblia-sagrada' },
  { title: 'Contato', name: 'WhatsApp', url: 'https://wa.me/+5583993577540/' }
]
</script>
