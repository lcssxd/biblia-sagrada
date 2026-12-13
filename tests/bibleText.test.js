import { describe, expect, it } from 'vitest'
import {
  normalizeForSearch,
  parseVerseList,
  verseToHtml,
  verseToPlain,
  versesReference
} from '~/utils/bibleText.js'

describe('verseToPlain (texto copiado/compartilhado)', () => {
  it('remove todas as marcações e notas de rodapé', () => {
    const text = '<pb/>Disse <J>Jesus:<f>[1]</f> Eu sou</J> o <i>caminho</i>.'
    expect(verseToPlain(text)).toBe('Disse Jesus: Eu sou o caminho.')
  })

  it('trata as marcações próprias da ACF', () => {
    const text = 'O S<font size=-1>ENHOR</font> é o meu <FI>pastor<Fi>;<CL>nada me faltará.'
    const plain = verseToPlain(text)
    expect(plain).not.toMatch(/[<>]/)
    expect(plain).toContain('SENHOR')
    expect(plain).toContain('pastor')
  })

  it('aceita o "</font" sem ">" que existe na ACF (Ez 16:43)', () => {
    expect(verseToPlain('diz o S<font size=-1>ENHOR</font Deus')).not.toMatch(/[<>]/)
  })
})

describe('verseToHtml (exibição)', () => {
  it('escapa HTML que não é marcação conhecida', () => {
    const html = verseToHtml('a <script>alert(1)</script> b')
    expect(html).not.toContain('<script>')
  })

  it('fecha a fala de Jesus aberta sem fechamento', () => {
    const html = verseToHtml('<J>Vinde a mim')
    expect((html.match(/<span/g) || []).length).toBe((html.match(/<\/span>/g) || []).length)
  })

  it('destaca o termo buscado ignorando acentos', () => {
    expect(verseToHtml('Porque Deus amou o mundo', 'deus')).toContain('search-mark')
  })
})

describe('referências', () => {
  it('agrupa versículos seguidos', () => {
    const verses = [1, 2, 3, 5, 7, 8].map(verse => ({ verse }))
    expect(versesReference(verses)).toBe('1-3, 5, 7-8')
    expect(versesReference(verses, ',')).toBe('1-3,5,7-8')
  })

  it('lê a lista de versículos do endereço', () => {
    expect([...parseVerseList('1-3,5')]).toEqual([1, 2, 3, 5])
    expect([...parseVerseList('16')]).toEqual([16])
    expect([...parseVerseList('abc,0,-2')]).toEqual([])
    expect(parseVerseList('1-100000').size).toBe(201) // limite contra endereços abusivos
  })
})

describe('busca', () => {
  it('ignora acentos e maiúsculas', () => {
    expect(normalizeForSearch('SENHOR Jó Êxodo')).toBe(normalizeForSearch('senhor jo exodo'))
  })
})
