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
  'Aplicativo reconstruído com Nuxt 4, Vue 3 e Tailwind CSS 4',
  'Aviso de nova versão com botão "Atualizar" (sem ficar preso a versões antigas salvas)',
  'Localizador de livros na Bíblia',
  'Ao abrir um livro, a lista de capítulos sempre começa no primeiro',
  'Marcações de cada tradução exibidas corretamente (palavras de Jesus, itálicos, SENHOR, notas)',
  'Copiar e compartilhar apenas o texto, sem marcações',
  'Busca ignora acentos e permite filtrar por testamento',
  'Versículo do dia selecionado para cada data, incluindo datas especiais',
  'Navegação entre capítulos continua no livro seguinte/anterior',
  'Cada passagem tem seu próprio endereço (ex.: /bible/joao/3/16), pronto para compartilhar',
  'Arraste para os lados para trocar de capítulo; o "voltar" do celular volta pelo caminho percorrido',
  'Abertura mais rápida: cada livro é baixado só quando é lido',
  'Livros em lista ou em grade',
  'Configurações reorganizadas com pré-visualização da fonte e verificação de atualizações'
]

const technologies = ['Nuxt 4', 'Vue 3', 'Pinia', 'Tailwind CSS 4', 'Vite PWA']

const links = [
  { title: 'Repositório', name: 'GitHub', url: 'https://github.com/lcssxd/biblia-sagrada' },
  { title: 'Contato', name: 'WhatsApp', url: 'https://wa.me/+5583993577540/' }
]
</script>
