/**
 * App instalado no Android: não desenha por trás da barra de navegação do sistema.
 * Com "viewport-fit=cover", depois de recarregar o espaço da barra pode vir zerado
 * e ela cobre o menu inferior. No iPhone o "cover" continua (área do indicador).
 */
export default defineNuxtPlugin(() => {
  if (!/Android/i.test(navigator.userAgent) || !window.matchMedia('(display-mode: standalone)').matches) return
  // Pelo useHead: alterada direto, o Nuxt devolve a tag original
  useHead({ meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }] })
})
