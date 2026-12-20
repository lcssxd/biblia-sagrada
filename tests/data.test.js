import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import books from '~/assets/json/books.json'
import db from '~/assets/json/db.json'
import { bibleUrl, bookSlug, chapterAfter } from '~/composables/useBibleData.js'
import { verseToHtml, verseToPlain, verseToWords } from '~/utils/bibleText.js'

const root = path.resolve('public/data/versions')
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'))

describe('endereços dos livros', () => {
  it('cada livro tem um endereço único', () => {
    const slugs = books.map(bookSlug)
    expect(new Set(slugs).size).toBe(books.length)
    slugs.forEach(slug => expect(slug).toMatch(/^[a-z0-9]+$/))
  })

  it('monta o endereço da passagem', () => {
    const joao = books.find(b => b.name === 'João')
    expect(bibleUrl(joao, 3, '16-18')).toBe('/bible/joao/3/16-18')
    expect(bibleUrl(joao)).toBe('/bible/joao')
    expect(bibleUrl(null)).toBe('/bible')
  })
})

describe('capítulo seguinte', () => {
  it('passa para o próximo livro e termina no Apocalipse', () => {
    const index = new Map(books.map(b => [b.book_number, 2]))
    const [first, second] = books
    expect(chapterAfter(index, first.book_number, 1).label).toBe(`${first.name} 2`)
    expect(chapterAfter(index, first.book_number, 2).label).toBe(`${second.name} 1`)
    expect(chapterAfter(index, books.at(-1).book_number, 2)).toBeNull()
    expect(chapterAfter(index, undefined, null)).toBeNull()
  })
})

describe.each(db.versions.map(v => v.abbrev))('dados da versão %s', version => {
  const index = read(`${version}/index.json`)

  it('o índice tem todos os livros', () => {
    expect(Object.keys(index.chapters).map(Number).sort((a, b) => a - b)).toEqual(books.map(b => b.book_number).sort((a, b) => a - b))
  })

  it('cada livro bate com o índice e não vaza marcações no texto copiado', () => {
    let total = 0
    const mismatches = []
    for (const book of books) {
      const data = read(`${version}/${book.book_number}.json`)
      const chapters = Object.keys(data.chapters).map(Number)
      expect(Math.max(...chapters), `${version} ${book.name}`).toBe(index.chapters[book.book_number])
      for (const verses of Object.values(data.chapters)) {
        for (const [verse, text] of verses) {
          expect(Number.isInteger(verse)).toBe(true)
          const plain = verseToPlain(text)
          // Colchetes legítimos ficam (variantes textuais); tags nunca
          expect(plain, `${version} ${book.name} ${verse}`).not.toMatch(/<\/?[a-zA-Z][^>]*>/)
          expect(verseToHtml(text)).not.toMatch(/<(script|font|FI|FO|CL|CM|pb)/i)
          // Narração: mesmas letras do texto copiado, e cada palavra tem seu lugar na tela
          const { html, words } = verseToWords(text)
          const letters = s => s.replace(/\s/g, '')
          if (letters(words.join('')) !== letters(plain)) mismatches.push(`${book.name} ${verse}: ${words.join(' ')} | ${plain}`)
          if (new Set([...html.matchAll(/data-word="(\d+)"/g)].map(m => m[1])).size !== words.length) mismatches.push(`spans ${book.name} ${verse}`)
          total++
        }
      }
    }
    expect(mismatches).toEqual([])
    expect(total).toBeGreaterThan(31000)
  })
})
