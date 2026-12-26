import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'

const SITE = 'https://biblia-sagrada-nuxt.vercel.app'
const DESCRIPTION = 'Leia, ouça e compare a Bíblia em cinco versões, com versículo do dia, estudo e músicas.'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',

  // Aplicação 100% client-side (SPA), como na versão anterior
  ssr: false,

  devtools: { enabled: false },

  modules: ['@pinia/nuxt', '@vite-pwa/nuxt'],

  runtimeConfig: {
    public: {
      appVersion: pkg.version
    }
  },

  css: ['~/assets/css/main.css'],

  // Cabeçalhos de cache (aplicados também na Vercel): o service worker e o
  // manifesto nunca podem ficar em cache, senão o aviso "Atualizar" não aparece.
  routeRules: {
    '/sw.js': { headers: { 'cache-control': 'public, max-age=0, must-revalidate' } },
    '/manifest.webmanifest': { headers: { 'cache-control': 'public, max-age=0, must-revalidate' } }
  },

  nitro: {
    // App de página única: na Vercel, /bible/<livro>/<capítulo>/<versículos> e /library/… não existem
    // como arquivo — todos abrem o app (200.html), que lê a passagem do endereço
    vercel: {
      config: {
        routes: [{ src: '^/(?:bible|library)(?:/.*)?$', dest: '/200.html' }]
      }
    }
  },

  vite: {
    plugins: [tailwindcss()]
  },

  app: {
    pageTransition: { name: 'fade', mode: 'out-in' },
    head: {
      title: 'Bíblia Sagrada',
      htmlAttrs: { lang: 'pt-BR' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: DESCRIPTION },
        // Prévia dos links compartilhados; nas passagens, scripts/link-preview troca título e descrição
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Bíblia Sagrada' },
        { property: 'og:locale', content: 'pt_BR' },
        { property: 'og:title', content: 'Bíblia Sagrada' },
        { property: 'og:description', content: DESCRIPTION },
        { property: 'og:image', content: `${SITE}/preview.png` },
        { property: 'og:image:type', content: 'image/png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Bíblia Sagrada' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'format-detection', content: 'telephone=no' },
        { name: 'theme-color', content: '#374151' }
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }]
    }
  },

  pwa: {
    // O usuário decide quando aplicar a nova versão (botão "Atualizar")
    registerType: 'prompt',
    manifest: {
      name: 'Sagrada Escritura',
      short_name: 'Sagrada Escritura',
      description: 'Aplicativo da Sagrada Escritura',
      lang: 'pt-BR',
      theme_color: '#374151',
      background_color: '#1f2937',
      display: 'standalone',
      start_url: '/',
      icons: [{ src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }]
    },
    generateSW: {
      navigateFallback: '/',
      globPatterns: ['**/*.{js,css,html,ico,svg,png,woff2}'],
      // Os textos bíblicos são grandes: ficam fora do precache e são
      // guardados sob demanda (funcionam offline depois da 1ª leitura)
      // 200.html/404.html entram na lista como "/200" e "/404", que a Vercel não
      // serve (404). Um único arquivo com erro impede a instalação do service
      // worker novo — e o app fica preso na versão antiga.
      globIgnores: ['data/**', 'preview.png', '200.html', '404.html'],
      cleanupOutdatedCaches: true,
      runtimeCaching: [
        {
          urlPattern: ({ url }) => url.pathname.startsWith('/data/'),
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'bible-data',
            expiration: { maxEntries: 400 }
          }
        }
      ]
    },
    client: {
      installPrompt: false,
      // Verifica novas versões a cada 30 minutos
      periodicSyncForUpdates: 60 * 30
    },
    devOptions: {
      enabled: false
    }
  }
})
