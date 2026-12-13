import books from '~/assets/json/books.json'
import db from '~/assets/json/db.json'

// Cache em memória compartilhado entre as páginas (evita baixar/parsear de novo)
const cache = new Map()

const fetchJSON = async url => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Falha ao carregar ${url}`)
  return response.json()
}

/** Versões sem títulos de seção */
const versionsWithoutStories = ['ACF']

/**
 * Carrega os versículos (e títulos) de uma versão.
 * Retorna também um índice por livro/capítulo para consultas rápidas.
 */
export function loadVersion(version) {
  if (cache.has(version)) return cache.get(version)

  const promise = (async () => {
    const base = `/data/versions/${version}`
    const [verses, stories] = await Promise.all([
      fetchJSON(`${base}/verses.json`),
      versionsWithoutStories.includes(version) ? Promise.resolve([]) : fetchJSON(`${base}/stories.json`).catch(() => [])
    ])

    const chapters = new Map() // "book:chapter" → versículos
    const chapterCount = new Map() // book → nº de capítulos
    for (const verse of verses) {
      const key = `${verse.book_number}:${verse.chapter}`
      if (!chapters.has(key)) chapters.set(key, [])
      chapters.get(key).push(verse)
      chapterCount.set(verse.book_number, Math.max(chapterCount.get(verse.book_number) || 0, verse.chapter))
    }

    const storiesByVerse = new Map() // "book:chapter:verse" → títulos
    for (const story of stories) {
      const key = `${story.book_number}:${story.chapter}:${story.verse}`
      if (!storiesByVerse.has(key)) storiesByVerse.set(key, [])
      const list = storiesByVerse.get(key)
      if (!list.includes(story.title)) list.push(story.title)
    }

    return { verses, chapters, chapterCount, storiesByVerse }
  })()

  cache.set(version, promise)
  promise.catch(() => cache.delete(version))
  return promise
}

export function useBooks() {
  const findBook = bookNumber => books.find(book => book.book_number === Number(bookNumber))

  const referenceName = (bookNumber, chapter, verse) => {
    const book = findBook(bookNumber)
    if (!book) return 'Livro não encontrado'
    return verse ? `${book.name} ${chapter}:${verse}` : `${book.name} ${chapter}`
  }

  const copyright = version => {
    const info = db.versions.find(item => item.abbrev === version)
    return info ? `${info.copyright} Todos os direitos reservados.` : ''
  }

  return { books, db, findBook, referenceName, copyright }
}
