/** APK da última versão publicada nas releases do GitHub (o endereço não muda) */
export const ANDROID_APK_URL = 'https://github.com/lcssxd/biblia-sagrada/releases/latest/download/biblia-sagrada.apk'

const LATEST_RELEASE_URL = 'https://api.github.com/repos/lcssxd/biblia-sagrada/releases/latest'

/** "4.10.0" é mais nova que "4.9.1" */
export function isNewerVersion(candidate, current) {
  const [a, b] = [candidate, current].map(version => version.replace(/^v/, '').split('.').map(Number))
  const index = a.findIndex((part, i) => part !== (b[i] || 0))
  return index >= 0 && a[index] > (b[index] || 0)
}

/** Versão da última release que já tem o APK, ou null */
export async function fetchAndroidVersion() {
  const response = await fetch(LATEST_RELEASE_URL)
  if (!response.ok) throw new Error(`GitHub respondeu ${response.status}`)
  const { tag_name: tag, assets = [] } = await response.json()
  return assets.some(asset => asset.name === 'biblia-sagrada.apk') ? tag.replace(/^v/, '') : null
}

/** Navegador no Android, onde "Instalar" baixa o APK em vez de instalar o app web */
export const offersAndroidApp = () => !isNative && /Android/i.test(navigator.userAgent)
