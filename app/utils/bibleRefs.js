import books from '~/assets/json/books.json'

const byAbbrev = new Map(books.map(book => [book.short_name, book]))
// Outras abreviaturas usadas nos textos da biblioteca
Object.entries({ Fl: 'Fp', Ex: 'Êx', '1Re': '1Rs', '2Re': '2Rs' }).forEach(([alias, name]) => byAbbrev.set(alias, byAbbrev.get(name)))

const BOOK = '(?:[123]\\s?)?[A-ZÀ-Ü][a-zà-ü]{0,2}'
// Entre passagens: ";", ": ", "e", ou vírgula antes de outro capítulo ou livro
const SEPARATOR = new RegExp(`([;,]?\\s+e\\s+|;\\s*(?:e\\s+)?|:\\s+|,\\s+(?=\\d+\\.\\d|${BOOK}\\s*\\d))`)
const PASSAGE = new RegExp(`^(\\s*)(${BOOK})?\\s*(\\d+)[.:](\\d+(?:\\s*[-,]\\s*\\d+)*)(\\.?\\s*)$`)
const CHAPTER = new RegExp(`^\\s*(${BOOK})\\s*\\d`)

/**
 * Divide "Rm 11.36; 1Co 2.6-7; 145.3" em trechos: os que são uma passagem levam
 * { book, chapter, verses }; os demais ficam só com o texto. Sem o nome do livro,
 * vale o último citado.
 */
export function parseRefs(text) {
  let book = null
  return (text || '').split(SEPARATOR).filter(Boolean).map(part => {
    // Mesmo sem versículo ("Sl 8"), o livro vale para as passagens seguintes
    const name = CHAPTER.exec(part)?.[1]
    if (name) book = byAbbrev.get(name.replace(/\s/g, '')) || null
    const match = PASSAGE.exec(part)
    if (!match || !book) return { text: part }
    return { text: part, book, chapter: Number(match[3]), verses: match[4].replace(/\s/g, '') }
  })
}
