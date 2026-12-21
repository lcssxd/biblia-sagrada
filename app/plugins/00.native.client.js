/** App Android: completa o que falta na página embutida em relação ao navegador */
const BAR_COLORS = {
  dark: { color: '#374151', darkIcons: false },
  old: { color: '#916442', darkIcons: false },
  light: { color: '#d1d5db', darkIcons: true }
}

const define = (target, name, value) => Object.defineProperty(target, name, { value, configurable: true })

export default defineNuxtPlugin(() => {
  if (!native) return

  const speech = createNativeSpeech(native, onNative)
  define(window, 'speechSynthesis', speech.speechSynthesis)
  define(window, 'SpeechSynthesisUtterance', speech.SpeechSynthesisUtterance)

  define(navigator, 'canShare', () => true)
  define(navigator, 'share', async ({ title = '', text = '', url = '', files }) => {
    if (files?.length) return shareNativeFile(files[0], files[0].name)
    native.share(title, [text, url].filter(Boolean).join('\n'))
  })

  // Barras do sistema e janelas de escolha (lista, relógio) no tema do app
  const root = document.documentElement
  const syncBars = () => {
    const theme = ['dark', 'old'].find(name => root.classList.contains(name)) || 'light'
    const { color, darkIcons } = BAR_COLORS[theme]
    native.setTheme(color, darkIcons, theme)
  }
  new MutationObserver(syncBars).observe(root, { attributes: true, attributeFilter: ['class'] })
  syncBars()

  // Toque na notificação do lembrete
  onNative('open', ({ path }) => navigateTo(path))
})
