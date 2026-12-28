<template>
  <AppPage title="Sobre" back="/settings">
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
  </AppPage>
</template>

<script setup>
const { db } = useBooks()
const appVersion = useRuntimeConfig().public.appVersion

const changelog = [
  'Referências dos catecismos corrigidas: abrem o livro e o versículo certos',
  'Referências bíblicas da biblioteca abrem em um painel, com botão para ler o capítulo',
  'O "voltar" do celular fecha o painel aberto, sem sair da página',
  'Busca sempre visível nos favoritos',
  'Avisos rápidos centralizados e mais fáceis de ler em telas pequenas',
  'Narração no app Android: a marcação se acerta com a voz a cada versículo',
  'Busca nos favoritos e nas marcações: por texto, livro ou anotação',
  'Ao abrir um versículo salvo e voltar, a busca continua como estava',
  'Telas revistas: campos, botões e listas iguais em todo o app',
  'Links compartilhados mostram a passagem na prévia'
]

const technologies = ['Nuxt 4', 'Vue 3', 'Pinia', 'Tailwind CSS 4', 'Vite PWA']

const links = [
  { title: 'Repositório', name: 'GitHub', url: 'https://github.com/lcssxd/biblia-sagrada' },
  { title: 'Contato', name: 'WhatsApp', url: 'https://wa.me/+5583993577540/' }
]
</script>
