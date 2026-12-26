/** Compartilha uma passagem (texto, referência e link); sem o recurso no navegador, copia o link */
export function useShareText() {
  const { copy } = useCopy()

  /** Retorna false se a pessoa desistiu ou se falhou */
  const shareText = async ({ label, version, text, url }) => {
    if (!navigator.share) return copy(url, 'Link copiado')
    try {
      await navigator.share({ title: label, text: `"${text}" (${label} ${version})`, url })
      return true
    } catch (error) {
      if (error?.name !== 'AbortError') console.error('Erro ao compartilhar:', error)
      return false
    }
  }

  return { shareText }
}
