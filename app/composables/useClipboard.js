export function useCopy() {
  const toast = useToast()

  const copy = async (text, successMessage = 'Copiado') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        // Fallback para navegadores sem a API Clipboard
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      toast.success(successMessage)
      return true
    } catch (err) {
      console.error('Erro ao copiar:', err)
      toast.error('Não foi possível copiar')
      return false
    }
  }

  return { copy }
}
