import { normalizeForSearch, verseToPlain } from './bibleText'

const clean = text => normalizeForSearch(text).replace(/\s+/g, ' ').trim()

/**
 * Busca nos salvos: o termo pode estar no texto do versículo, na referência
 * ("joão 3", "1 joão 4:8") ou na anotação. Não diferencia acentos nem maiúsculas.
 */
export function matchesSaved({ reference, text, note = '' }, query) {
  const needle = clean(query)
  if (!needle) return true
  // Os livros numerados não têm espaço no nome ("1João"), mas é comum escrever com
  const compact = value => clean(value).replace(/ /g, '')
  return compact(reference).startsWith(compact(query)) ||
    clean(verseToPlain(text)).includes(needle) ||
    clean(note).includes(needle)
}
