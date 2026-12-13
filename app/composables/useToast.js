const toasts = ref([])
let nextId = 0

export function useToast() {
  const show = (message, type = 'success', timeout = 3000) => {
    const id = ++nextId
    toasts.value.push({ id, message, type })
    setTimeout(() => remove(id), timeout)
  }
  const remove = id => {
    toasts.value = toasts.value.filter(toast => toast.id !== id)
  }
  return {
    toasts,
    remove,
    success: message => show(message, 'success'),
    error: message => show(message, 'error'),
    info: message => show(message, 'info')
  }
}
