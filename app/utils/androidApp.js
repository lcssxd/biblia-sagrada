/** APK da última versão publicada nas releases do GitHub (o endereço não muda) */
export const ANDROID_APK_URL = 'https://github.com/lcssxd/biblia-sagrada/releases/latest/download/biblia-sagrada.apk'

/** Navegador no Android, onde "Instalar" baixa o APK em vez de instalar o app web */
export const offersAndroidApp = () => !isNative && /Android/i.test(navigator.userAgent)
