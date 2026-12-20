/**
 * Aviso de versão nova no app Android. O site se atualiza pelo service worker;
 * o app compara a própria versão com a última release e baixa o novo APK.
 */
const CHECK_INTERVAL = 6 * 60 * 60 * 1000

const available = ref(false)
const dismissed = ref(false)
let lastCheck = 0

export function useNativeUpdate() {
  const current = useRuntimeConfig().public.appVersion

  /** Falha (sem internet, por exemplo) com exceção */
  const check = async () => {
    const latest = await fetchAndroidVersion()
    lastCheck = Date.now()
    available.value = Boolean(latest) && isNewerVersion(latest, current)
    return available.value
  }

  /** Ao abrir o app e ao voltar para ele, no máximo a cada 6 horas */
  const checkQuietly = () => {
    if (!navigator.onLine || Date.now() - lastCheck < CHECK_INTERVAL) return
    check().catch(error => console.warn('Não foi possível verificar atualizações:', error))
  }

  /** Abre no navegador, que baixa o arquivo; o Android confirma a instalação */
  const download = () => {
    window.location.href = ANDROID_APK_URL
  }

  return { available, dismissed, check, checkQuietly, download }
}
