/** Título e descrição da prévia de um link, a partir do endereço da página */
import { parseVerseList, verseToPlain } from '../../app/utils/bibleText.js'
import { findArea, findWork } from '../../app/composables/useLibrary.js'

const MAX_DESCRIPTION = 280

export const DEFAULT_META = {
  title: 'Bíblia Sagrada',
  description: 'Leia, ouça e compare a Bíblia em cinco versões, com versículo do dia, estudo e músicas.'
}

// Mesma regra de "bookSlug" (useBibleData.js), que depende do Nuxt
const slugOf = name => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

const shorten = text => {
  if (text.length <= MAX_DESCRIPTION) return text
  const cut = text.slice(0, MAX_DESCRIPTION)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')}…`
}

/**
 * @param books    lista de livros (books.json)
 * @param version  versão do texto mostrado
 * @param readBook (nº do livro) → { chapters }
 * @param readWork (id da obra) → { sections }
 */
export function createLinkMeta({ books, version, readBook, readWork }) {
  const bySlug = new Map(books.map(book => [slugOf(book.name), book]))

  const bibleMeta = async ([slug, chapter, versesPart]) => {
    const book = bySlug.get(String(slug || '').toLowerCase())
    if (!book) return null
    if (!chapter) return { title: book.name, description: `Leia ${book.name} na Bíblia Sagrada.` }
    const { chapters } = await readBook(book.book_number)
    const all = Object.hasOwn(chapters, chapter) ? chapters[chapter] : null
    if (!all) return null
    const wanted = parseVerseList(versesPart)
    const chosen = all.filter(([verse, text]) => text && wanted.has(verse))
    const reference = `${book.name} ${chapter}${chosen.length ? `:${versesPart}` : ''}`
    const text = (chosen.length ? chosen : all).map(([, verse]) => verseToPlain(verse)).filter(Boolean).join(' ')
    return { title: `${reference} ${version}`, description: shorten(text) }
  }

  const libraryMeta = async ([areaId, workId, itemId]) => {
    const area = findArea(areaId)
    if (!area) return null
    if (!workId) return { title: area.name, description: area.works.map(work => work.name).join(', ') }
    const work = findWork(areaId, workId)
    if (!work) return null
    const list = { title: work.name, description: work.detail }
    if (!itemId) return list
    const item = (await readWork(work.id)).sections.flatMap(section => section.items).find(entry => entry.id === itemId)
    if (!item) return list
    const label = work.label?.(item)
    const text = (item.blocks || []).map(block => block.text || block.lines.map(line => line.replace(/^\d+\s+/, '')).join(' ')).join(' ')
    return {
      title: label && label !== item.title ? `${label}: ${item.title}` : item.title,
      description: text ? shorten(text) : work.name
    }
  }

  return async path => {
    try {
      const [root, ...parts] = path.split('/').filter(Boolean).map(decodeURIComponent)
      const meta = root === 'bible' ? await bibleMeta(parts) : root === 'library' ? await libraryMeta(parts) : null
      return meta || DEFAULT_META
    } catch {
      return DEFAULT_META
    }
  }
}

const escapeAttribute = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Troca título e descrição da página gerada; o resto (imagem, app) continua igual */
export function applyMeta(html, { title, description }, url) {
  const set = (page, attribute, name, value) =>
    page.replace(new RegExp(`(<meta ${attribute}="${name}" content=")[^"]*`), (_, start) => start + escapeAttribute(value))
  let page = html.replace(/<title>[^<]*/, () => `<title>${escapeAttribute(title)}`)
  page = set(page, 'name', 'description', description)
  page = set(page, 'property', 'og:title', title)
  page = set(page, 'property', 'og:description', description)
  return page.replace('</head>', () => `<meta property="og:url" content="${escapeAttribute(url)}"></head>`)
}
