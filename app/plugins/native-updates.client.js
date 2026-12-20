/** App Android: procura uma versão nova ao abrir e ao voltar para o app */
export default defineNuxtPlugin(() => {
  if (!isNative) return
  const { checkQuietly } = useNativeUpdate()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkQuietly()
  })
  checkQuietly()
})
