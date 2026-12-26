import books from '~/assets/json/books.json'

const byAbbrev = new Map(books.map(book => [book.short_name, book]))

/**
 * Divide "Rm 11.36; 1Co 2.6-7; 145.3" em trechos: os que são uma passagem levam
 * { book, chapter, verses }; os demais ficam só com o texto. Sem o nome do livro,
 * vale o último citado.
 */
export function parseRefs(text) {
  let book = null
  return (text || '').split(/([;:]\s+|;|\s+e\s+|,\s+(?=\d+\.\d))/).filter(Boolean).map(part => {
    const match = /^(\s*)((?:[123]\s?)?[A-ZÀ-Ü][a-zà-ü]{0,2})?\s*(\d+)\.(\d+(?:\s*[-,]\s*\d+)*)(\.?\s*)$/.exec(part)
    if (!match) return { text: part }
    if (match[2]) book = byAbbrev.get(match[2].replace(/\s/g, '')) || null
    if (!book) return { text: part }
    return { text: part, book, chapter: Number(match[3]), verses: match[4].replace(/\s/g, '') }
  })
}
