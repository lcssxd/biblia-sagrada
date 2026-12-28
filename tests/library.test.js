import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { filterSections, LIBRARY } from '~/composables/useLibrary.js'
import { parseRefs } from '~/utils/bibleRefs.js'
import { parseVerseList, pickVerses } from '~/utils/bibleText.js'

const read = id => JSON.parse(fs.readFileSync(`public/data/library/${id}.json`, 'utf8')).sections
const itemsOf = id => read(id).flatMap(section => section.items)

describe('biblioteca', () => {
  it.each(LIBRARY.flatMap(area => area.works.map(work => work.id)))('%s: partes com itens e endereços únicos', id => {
    const sections = read(id)
    sections.forEach(section => expect(section.items.length, section.name).toBeGreaterThan(0))
    expect(new Set(sections.map(s => s.name)).size).toBe(sections.length)
    const items = itemsOf(id)
    expect(new Set(items.map(i => i.id)).size).toBe(items.length)
    items.forEach(item => {
      expect(item.id).toMatch(/^[\w-]+$/)
      expect(item.title).toBeTruthy()
      item.blocks?.forEach(block => expect((block.text || block.lines.join('')).length, `${id} ${item.id}`).toBeGreaterThan(3))
    })
  })

  it('os textos de Westminster estão completos', () => {
    const numbers = id => itemsOf(id).map(i => Number(i.id)).filter(Boolean)
    const upTo = n => Array.from({ length: n }, (_, i) => i + 1)
    expect(numbers('confissao-de-fe')).toEqual(upTo(33))
    expect(numbers('catecismo-maior')).toEqual(upTo(196))
    expect(numbers('breve-catecismo')).toEqual(upTo(107))
    itemsOf('confissao-de-fe').forEach(c => expect(c.blocks.map(b => b.n)).toEqual(upTo(c.blocks.length)))
  })

  it('busca por número, título sem acento e texto', () => {
    const hymns = read('novo-cantico')
    expect(filterSections(hymns, '003')[0].items[0].title).toBe('A Igreja em Adoração')
    expect(filterSections(hymns, 'trindade santissima').flatMap(s => s.items).map(i => i.number)).toEqual(['11'])
    expect(filterSections(read('breve-catecismo'), 'glorificar a deus').flatMap(s => s.items)[0].id).toBe('1')
    expect(filterSections(hymns, 'zzzz')).toEqual([])
  })
})

describe('referências', () => {
  it('reconhece passagens e repete o último livro', () => {
    const found = parseRefs('Rm 11.36; 1Co 10.31; Sl 90.2; 145.3 e 139.1, 2, 7.').filter(r => r.book)
    expect(found.map(r => `${r.book.short_name} ${r.chapter}:${r.verses}`)).toEqual(['Rm 11:36', '1Co 10:31', 'Sl 90:2', 'Sl 145:3', 'Sl 139:1,2,7'])
  })

  it('escolhe os versículos citados, com o anterior quando a versão os junta', () => {
    const list = [[1, 'a'], [2, 'b'], [3, 'c'], [4, ''], [5, 'e']].map(([verse, text]) => ({ verse, text }))
    const pick = raw => pickVerses(list, raw).map(v => v.verse)
    expect(pick('1-2,5')).toEqual([1, 2, 5])
    expect(pick('4')).toEqual([3])
    expect(pick('3-4')).toEqual([3])
    expect(pick('6')).toEqual([5])
    expect(pick('9')).toEqual([])
    expect(pickVerses([], '1')).toEqual([])
  })

  it('segue o livro certo depois de vírgula, "e" e outras abreviaturas', () => {
    const found = raw => parseRefs(raw).filter(r => r.book).map(r => `${r.book.short_name} ${r.chapter}:${r.verses}`)
    expect(found('Ap 1.18; Jo 2.19, e 10.18; Rm 1.4')).toEqual(['Ap 1:18', 'Jo 2:19', 'Jo 10:18', 'Rm 1:4'])
    expect(found('Sl 130.7; e 37.4; Fl 4.6; 1Re 2.10')).toEqual(['Sl 130:7', 'Sl 37:4', 'Fp 4:6', '1Rs 2:10'])
    expect(found('Gl 4.4, Rm 5.19; 1Co 13.4, 5, 1Sm 19.4, 5; Hb 1:1')).toEqual(['Gl 4:4', 'Rm 5:19', '1Co 13:4,5', '1Sm 19:4,5', 'Hb 1:1'])
    expect(found('Rm 1.1; Sl 8; 9.1')).toEqual(['Rm 1:1', 'Sl 9:1'])
  })

  it('toda referência da biblioteca aponta para versículos que existem', () => {
    const cache = {}
    const chapterOf = ({ book, chapter }) => {
      cache[book.book_number] ??= JSON.parse(fs.readFileSync(`public/data/versions/ACF/${book.book_number}.json`, 'utf8')).chapters
      return (cache[book.book_number][chapter] || []).map(([verse, text]) => ({ verse, text }))
    }
    const broken = ['catecismo-maior', 'breve-catecismo'].flatMap(id => itemsOf(id).flatMap(item =>
      parseRefs(item.refs).filter(ref => ref.book).filter(ref => {
        const verses = new Set(chapterOf(ref).map(v => v.verse))
        return [...parseVerseList(ref.verses)].some(n => !verses.has(n))
      }).map(ref => `${id} ${item.id}: ${ref.text}`)
    ))
    expect(broken).toEqual([])
  })

  it('não perde texto nem inventa livro', () => {
    const text = 'Veja-se Confissão de Fé, Cap. XXVII; Xx 3.4'
    const parts = parseRefs(text)
    expect(parts.map(p => p.text).join('')).toBe(text)
    expect(parts.some(p => p.book)).toBe(false)
  })
})
