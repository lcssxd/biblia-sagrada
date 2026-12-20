import books from '~/assets/json/books.json'
import db from '~/assets/json/db.json'

/**
 * Dados das versões, divididos para carregar só o necessário:
 *   /data/versions/<V>/index.json        → { chapters: { <livro>: <nº de capítulos> } }
 *   /data/versions/<V>/<livro>.json      → { chapters: { <cap>: [[versículo, texto], …] },
 *                                            stories: [[cap, versículo, título], …] }
 * Abrir um capítulo baixa só o livro dele; a busca baixa todos (uma vez).
 */

// Cache em memória compartilhado entre as páginas (evita baixar/parsear de novo)
const cache = new Map()

const fetchJSON = async url => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Falha ao carregar ${url}`)
  return response.json()
}

const cached = (key, load) => {
  if (cache.has(key)) return cache.get(key)
  const promise = load()
  cache.set(key, promise)
  promise.catch(() => cache.delete(key))
  return promise
}

/** Nº de capítulos de cada livro: Map(livro → capítulos) */
export function loadIndex(version) {
  return cached(`${version}:index`, async () => {
    const { chapters } = await fetchJSON(`/data/versions/${version}/index.json`)
    return new Map(Object.entries(chapters).map(([book, count]) => [Number(book), count]))
  })
}

/** Um livro: Map(capítulo → versículos) e Map("cap:versículo" → títulos) */
export function loadBook(version, bookNumber) {
  const book = Number(bookNumber)
  return cached(`${version}:${book}`, async () => {
    const raw = await fetchJSON(`/data/versions/${version}/${book}.json`)

    const chapters = new Map()
    for (const [chapter, verses] of Object.entries(raw.chapters)) {
      chapters.set(Number(chapter), verses.map(([verse, text]) => ({ book_number: book, chapter: Number(chapter), verse, text })))
    }

    const storiesByVerse = new Map()
    for (const [chapter, verse, title] of raw.stories) {
      const key = `${chapter}:${verse}`
      if (!storiesByVerse.has(key)) storiesByVerse.set(key, [])
      const list = storiesByVerse.get(key)
      if (!list.includes(title)) list.push(title)
    }

    return { chapters, storiesByVerse }
  })
}

/** Capítulo seguinte, passando para o próximo livro; null no fim da Bíblia */
export function chapterAfter(index, bookNumber, chapter) {
  const position = books.findIndex(b => b.book_number === bookNumber)
  const book = books[position]
  if (!book || !chapter) return null
  const count = index.get(bookNumber) || 0
  const target = chapter < count ? { book, chapter: chapter + 1 } : { book: books[position + 1], chapter: 1 }
  return target.book ? { ...target, label: `${target.book.name} ${target.chapter}` } : null
}

/** Versículos de um capítulo */
export async function loadChapter(version, bookNumber, chapter) {
  const { chapters } = await loadBook(version, bookNumber)
  return chapters.get(Number(chapter)) || []
}

/** Todos os versículos da versão, na ordem bíblica (usado pela busca) */
export function loadAllVerses(version) {
  return cached(`${version}:all`, async () => {
    const all = await Promise.all(books.map(book => loadBook(version, book.book_number)))
    return all.flatMap(({ chapters }) => [...chapters.values()].flat())
  })
}

/** Endereço amigável do livro: "João" → "joao", "1 Coríntios" → "1corintios" */
export const bookSlug = book =>
  book.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

const booksBySlug = new Map(books.map(book => [bookSlug(book), book]))

/**
 * Endereço de uma passagem: /bible/joao/3/16 (versículos: "16", "16-18" ou "1,3")
 */
export function bibleUrl(book, chapter, verses) {
  if (!book) return '/bible'
  let url = `/bible/${bookSlug(book)}`
  if (chapter) url += `/${chapter}`
  if (chapter && verses) url += `/${verses}`
  return url
}

export function useBooks() {
  const findBook = bookNumber => books.find(book => book.book_number === Number(bookNumber))

  const findBookBySlug = slug => booksBySlug.get(String(slug || '').toLowerCase())

  const referenceName = (bookNumber, chapter, verse) => {
    const book = findBook(bookNumber)
    if (!book) return 'Livro não encontrado'
    return verse ? `${book.name} ${chapter}:${verse}` : `${book.name} ${chapter}`
  }

  const copyright = version => {
    const info = db.versions.find(item => item.abbrev === version)
    return info ? `${info.copyright} Todos os direitos reservados.` : ''
  }

  return { books, db, findBook, findBookBySlug, referenceName, copyright }
}
