import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyMeta, createLinkMeta, DEFAULT_META } from '../scripts/link-preview/meta.js'
import { bookSlug } from '~/composables/useBibleData'

const json = path => JSON.parse(readFileSync(path, 'utf8'))
const books = json('app/assets/json/books.json')
const linkMeta = createLinkMeta({
  books,
  version: 'ARA',
  readBook: async number => json(`public/data/versions/ARA/${number}.json`),
  readWork: async id => json(`public/data/library/${id}.json`)
})

describe('prévia dos links', () => {
  it('mostra a referência e o texto dos versículos', async () => {
    const one = await linkMeta('/bible/joao/3/16')
    expect(one.title).toBe('João 3:16 ARA')
    expect(one.description).toMatch(/^Porque Deus amou/)
    expect(one.description).not.toMatch(/[<>]/)
    expect((await linkMeta('/bible/joao/3/16-17')).title).toBe('João 3:16-17 ARA')
  })

  it('capítulo inteiro: começo do texto, sem passar do limite', async () => {
    const { title, description } = await linkMeta('/bible/salmos/119')
    expect(title).toBe('Salmos 119 ARA')
    expect(description.length).toBeLessThanOrEqual(281)
    expect(description.endsWith('…')).toBe(true)
  })

  it('reconhece o endereço de todos os livros', async () => {
    for (const book of books) expect((await linkMeta(`/bible/${bookSlug(book)}`)).title).toBe(book.name)
  })

  it('estudo e músicas', async () => {
    expect((await linkMeta('/library/study/breve-catecismo/1')).title).toBe('Pergunta 1: Qual é o fim principal do homem?')
    expect(await linkMeta('/library/music/novo-cantico/001')).toEqual({ title: 'Hino 1: Doxologia', description: 'Hinário Novo Cântico' })
    expect((await linkMeta('/library/music')).title).toBe('Músicas')
  })

  it('endereço inválido usa a prévia geral', async () => {
    for (const path of ['/', '/bible', '/bible/nada/1', '/bible/joao/99', '/bible/joao/constructor', '/library/x/y', '/bible/%E0%A4%A'])
      expect(await linkMeta(path)).toEqual(DEFAULT_META)
  })

  it('põe os textos na página com segurança', () => {
    const page = '<head><title>A</title><meta name="description" content="b"><meta property="og:title" content="c"><meta property="og:description" content="d"></head>'
    const html = applyMeta(page, { title: 'João "$&" <b>', description: 'x & y' }, 'https://a/b')
    expect(html).toContain('<title>João &quot;$&amp;&quot; &lt;b&gt;</title>')
    expect(html).toContain('<meta property="og:description" content="x &amp; y">')
    expect(html).toContain('<meta property="og:url" content="https://a/b"></head>')
  })
})
