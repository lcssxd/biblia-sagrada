/**
 * App Android (pasta android/): a mesma página roda dentro dele, com a ponte
 * window.BibliaAndroid (veja Bridge.java). No navegador, "native" é null.
 */
export const native = globalThis.BibliaAndroid || null
export const isNative = Boolean(native)

const listeners = new Map()

if (native) {
  // Chamado pelo Android (MainActivity.emit)
  globalThis.__bibliaNative = (event, data) => [...(listeners.get(event) || [])].forEach(handler => handler(data))
}

/** Escuta um aviso do Android; devolve a função que para de escutar */
export function onNative(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set())
  listeners.get(event).add(handler)
  return () => listeners.get(event).delete(handler)
}

/** Abre o compartilhamento do Android com um arquivo */
export async function shareNativeFile(blob, name) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  if (!native.shareFile(name, blob.type, base64)) throw new Error('Não foi possível compartilhar o arquivo')
}
