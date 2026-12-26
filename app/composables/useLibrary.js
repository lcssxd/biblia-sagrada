import { normalizeForSearch } from '../utils/bibleText.js'

/**
 * Biblioteca: materiais de estudo e músicas.
 * Cada obra é um arquivo em /data/library/<id>.json, dividido em partes:
 *   { sections: [{ name, items: [{ id, title, number?, subtitle?, refs?,
 *                                  blocks: [{ n?, text } ou { n?, lines }] }] }] }
 */
export const LIBRARY = [
  {
    id: 'study',
    name: 'Estudo',
    works: [
      {
        id: 'confissao-de-fe',
        name: 'Confissão de Fé de Westminster',
        detail: '33 capítulos',
        search: 'Buscar capítulo ou texto',
        label: item => `Capítulo ${item.id}`
      },
      {
        id: 'catecismo-maior',
        name: 'Catecismo Maior de Westminster',
        detail: '196 perguntas e respostas',
        search: 'Buscar pergunta ou texto',
        label: item => `Pergunta ${item.id}`
      },
      {
        id: 'breve-catecismo',
        name: 'Breve Catecismo de Westminster',
        detail: '107 perguntas e respostas',
        search: 'Buscar pergunta ou texto',
        label: item => (/^\d+$/.test(item.id) ? `Pergunta ${item.id}` : 'Anexo')
      }
    ]
  },
  {
    id: 'music',
    name: 'Músicas',
    works: [
      {
        id: 'novo-cantico',
        name: 'Hinário Novo Cântico',
        detail: '400 hinos',
        search: 'Buscar número ou título',
        label: item => `Hino ${item.number}`,
        // Sem "blocks" no hino: a letra é da editora e só entra com autorização
        missing: 'A letra deste hino pertence à Editora Cultura Cristã e ainda não está disponível no aplicativo.'
      },
      {
        id: 'salterio',
        name: 'Saltério Reformado',
        detail: '164 salmos metrificados',
        search: 'Buscar salmo ou trecho',
        credit: 'Comissão Brasileira de Salmodia (CC0, domínio público)'
      }
    ]
  }
]

export const findArea = id => LIBRARY.find(area => area.id === id)
export const findWork = (area, id) => findArea(area)?.works.find(work => work.id === id)

const cache = new Map()

export function loadWork(id) {
  if (!cache.has(id)) {
    const promise = fetch(`/data/library/${id}.json`).then(response => {
      if (!response.ok) throw new Error(`Falha ao carregar ${id}`)
      return response.json()
    })
    promise.catch(() => cache.delete(id))
    cache.set(id, promise)
  }
  return cache.get(id)
}

/** Número curto mostrado na lista (salmos e anexos já o trazem no título) */
export const itemNumber = item => item.number || (/^\d+$/.test(item.id) ? item.id : '')

const itemText = item =>
  [item.title, item.subtitle, ...(item.blocks || []).map(block => block.text || block.lines.join(' '))].filter(Boolean).join(' ')

const searchCache = new WeakMap()
const plainText = item => {
  if (!searchCache.has(item)) searchCache.set(item, normalizeForSearch(itemText(item)))
  return searchCache.get(item)
}

/** Partes que têm algo com o termo: só números procuram pelo número do item */
export function filterSections(sections, query) {
  const needle = normalizeForSearch(query).replace(/\s+/g, ' ').trim()
  if (!needle) return sections
  const digits = /^\d+$/.test(needle) ? String(Number(needle)) : ''
  const matches = item =>
    digits
      ? (itemNumber(item) || item.id).startsWith(digits)
      : plainText(item).includes(needle)
  return sections
    .map(section => ({ ...section, items: section.items.filter(matches) }))
    .filter(section => section.items.length)
}

// Busca e rolagem de cada obra, para voltar ao mesmo ponto da lista
export const libraryPosition = new Map()
