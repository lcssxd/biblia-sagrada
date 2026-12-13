/**
 * Gera uma imagem com o versículo, nas cores do tema escolhido,
 * e compartilha ou baixa o arquivo.
 *
 * Formatos (tamanhos recomendados pelo Instagram):
 * - feed: 1080×1350 (4:5), o maior que o feed mostra sem cortar
 * - story: 1080×1920 (9:16), stories, reels e status do WhatsApp;
 *   o texto fica longe do topo e da base, cobertos pela interface do app
 */
const WIDTH = 1080
const PADDING = 110

export const IMAGE_FORMATS = {
  feed: { id: 'feed', name: 'Feed', hint: 'Post em pé, 1080 × 1350 (4:5)', height: 1350, safeTop: 0, safeBottom: 0, maxSize: 68 },
  story: { id: 'story', name: 'Story / Reels', hint: 'Tela cheia, 1080 × 1920 (9:16), também para o status', height: 1920, safeTop: 250, safeBottom: 300, maxSize: 76 }
}

const PALETTES = {
  light: { top: '#f9fafb', bottom: '#e5e7eb', text: '#1f2937', muted: '#6b7280', accent: '#9ca3af' },
  dark: { top: '#1f2937', bottom: '#111827', text: '#f9fafb', muted: '#9ca3af', accent: '#4b5563' },
  old: { top: '#f3e9e0', bottom: '#e5d3c1', text: '#5c3d27', muted: '#916442', accent: '#c4a484' }
}

/** Quebra o texto em linhas que cabem na largura */
const wrap = (ctx, text, maxWidth) => {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

export function drawVerseImage({ text, reference, theme, fontFamily, format = 'feed' }) {
  const palette = PALETTES[theme] || PALETTES.dark
  const { height: HEIGHT, safeTop, safeBottom, maxSize } = IMAGE_FORMATS[format] || IMAGE_FORMATS.feed
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')

  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  gradient.addColorStop(0, palette.top)
  gradient.addColorStop(1, palette.bottom)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Aspas decorativas
  ctx.fillStyle = palette.accent
  ctx.font = `bold 220px Georgia, serif`
  ctx.textBaseline = 'top'
  ctx.fillText('“', PADDING - 20, safeTop + 60)

  // Maior fonte em que o texto cabe
  const maxWidth = WIDTH - PADDING * 2
  const maxHeight = HEIGHT - safeTop - safeBottom - 420
  let size = maxSize
  let lines = []
  let lineHeight = 0
  for (; size >= 40; size -= 2) {
    ctx.font = `${size}px ${fontFamily}`
    lines = wrap(ctx, `“${text}”`, maxWidth)
    lineHeight = size * 1.45
    if (lines.length * lineHeight <= maxHeight) break
  }
  // Seleção muito longa (letra mínima legível): corta no limite com reticências
  const maxLines = Math.floor(maxHeight / lineHeight)
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s,;:.]*\S*$/, '') + '…\u201D'
  }

  ctx.fillStyle = palette.text
  ctx.textBaseline = 'alphabetic'
  const blockHeight = lines.length * lineHeight
  let y = safeTop + (HEIGHT - safeTop - safeBottom - blockHeight) / 2 + size - 40
  for (const line of lines) {
    ctx.fillText(line, PADDING, y)
    y += lineHeight
  }

  // Referência
  ctx.fillStyle = palette.accent
  ctx.fillRect(PADDING, y + 10, 90, 5)
  ctx.fillStyle = palette.muted
  ctx.font = `600 ${Math.max(34, Math.round(size * 0.7))}px ${fontFamily}`
  ctx.fillText(reference, PADDING, y + 80)

  // Rodapé
  ctx.font = `30px ${fontFamily}`
  ctx.fillStyle = palette.muted
  ctx.fillText('Sagrada Escritura', PADDING, HEIGHT - safeBottom - 80)

  return canvas
}

export function useVerseImage() {
  const toast = useToast()

  /** Compartilha a imagem (celular) ou baixa o arquivo (computador) */
  const shareImage = async options => {
    const canvas = drawVerseImage(options)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) return toast.error('Não foi possível gerar a imagem')
    const file = new File([blob], options.fileName || 'versiculo.png', { type: 'image/png' })

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: options.reference })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
        console.error('Erro ao compartilhar imagem:', error)
      }
    }

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success('Imagem salva')
  }

  return { shareImage }
}
