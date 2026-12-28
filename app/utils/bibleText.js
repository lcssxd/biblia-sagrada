/**
 * Tratamento das marcações (formato MyBible) usadas pelas versões.
 *
 * Tags encontradas nos arquivos:
 *  - Todas:  <J>…</J>            palavras de Jesus (vermelho)
 *  - ARA/NAA/NTLH/NVI:
 *            <pb/>               quebra de parágrafo
 *            <t>…</t>            linhas de poesia
 *            <f>…</f>            marcador de nota de rodapé ([1], ⓐ, [5†]…)
 *            <e>…</e>            ênfase / sobrescrito dos Salmos
 *            <n>…</n>            número de versículo agrupado ([1], [9-10])
 *            <i>…</i>            itálico (ex.: "Pausa" na NVI)
 *  - ACF:    <FI>…<Fi>           palavras acrescentadas pelos tradutores (itálico)
 *            <FO>…<Fo>           citação do Antigo Testamento
 *            <CL> <CM>           quebra de linha / parágrafo
 *            <FRr>               fim de fala (sem fechamento de <J>)
 *            S<font size=-1>ENHOR</font>   versalete (SENHOR)
 *            <font color=red><sup><b>32</b></sup></font>  nº de versículo embutido
 *  - Títulos (stories): <x>130 1:1-4</x>  referências cruzadas
 */

const escapeHtml = text =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const unescapeHtml = text =>
  text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')

const normalizeSpaces = text =>
  text
    .replace(/‎/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?”’)])/g, '$1')
    .replace(/([“‘(])\s+/g, '$1')
    .trim()

/** Remove conteúdos que nunca devem aparecer (notas de rodapé) */
const removeFootnotes = text => text.replace(/<f>.*?<\/f>/gs, '')

/** Normaliza as tags específicas da ACF para o mesmo vocabulário das demais */
const normalizeVersionTags = text =>
  text
    .replace(/<FI>/g, '<i>').replace(/<Fi>/g, '</i>')
    .replace(/<FO>/g, '<q>').replace(/<Fo>/g, '</q>')
    .replace(/<FRr>/g, '</J>')
    .replace(/<font color=[^>]*><sup>\s*‎?<b>(.*?)<\/b><\/sup><\/font>/g, '<n>$1</n>')
    .replace(/<font size=-1>(.*?)<\/font>?/g, '<sc>$1</sc>') // há um "</font" sem ">" na ACF (Ez 16:43)
    .replace(/<CL>|<CM>|<pb\/>/g, ' ')

/** Garante que <J> aberto sem fechamento termine no fim do texto */
const balanceJesusTag = text => {
  const opens = (text.match(/<J>/g) || []).length
  const closes = (text.match(/<\/J>/g) || []).length
  return opens > closes ? text + '</J>'.repeat(opens - closes) : text
}

/**
 * HTML seguro para exibição do versículo.
 * @param {string} text texto bruto do versículo
 * @param {string} [highlight] termo a destacar (busca)
 */
export function verseToHtml(text, highlight = '') {
  if (!text) return ''
  let t = balanceJesusTag(normalizeVersionTags(removeFootnotes(text)))

  // Separa em tokens de tag e de texto para escapar só o texto
  const allowed = {
    J: ['<span class="j-tag">', '</span>'],
    i: ['<em class="italic">', '</em>'],
    e: ['<em class="italic">', '</em>'],
    q: ['<span class="quote-tag">', '</span>'],
    sc: ['<span class="small-caps">', '</span>'],
    n: ['<sup class="superscript">', '</sup>'],
    t: ['', ' ']
  }

  let html = ''
  const regex = /<(\/?)([a-zA-Z]+)\s*\/?>/g
  let last = 0
  let match
  while ((match = regex.exec(t))) {
    html += escapeHtml(t.slice(last, match.index))
    const [, closing, name] = match
    const map = allowed[name]
    if (map) html += closing ? map[1] : map[0]
    else html += ' '
    last = regex.lastIndex
  }
  html += escapeHtml(t.slice(last))

  // Números de versículo agrupados: "[9-10]" → "9-10"
  html = html.replace(/<sup class="superscript">\[?(.*?)\]?<\/sup>/g, '<sup class="superscript">$1</sup>')
  html = normalizeSpaces(html)

  if (highlight) html = highlightHtml(html, highlight)
  return html
}

/**
 * Versículo dividido em palavras, para a narração: no HTML cada palavra fica em
 * <span data-word="n">, e "words" tem as mesmas palavras, na mesma ordem.
 * Uma palavra pode ocupar mais de um span ("S" + "ENHOR" em versalete).
 */
export function verseToWords(text) {
  const words = []
  let open = false // a próxima letra continua a palavra anterior?
  let inNumber = false // nº de versículo embutido: aparece, mas não é lido
  const html = verseToHtml(text).replace(/<[^>]+>|[^<\s]+|\s+/g, token => {
    if (token[0] === '<') {
      if (token.startsWith('<sup')) inNumber = true
      if (token === '</sup>') {
        inNumber = false
        open = false
      }
      return token
    }
    if (!token.trim()) {
      open = false
      return token
    }
    if (inNumber) return token
    if (open) words[words.length - 1] += unescapeHtml(token)
    else words.push(unescapeHtml(token))
    open = true
    return `<span data-word="${words.length - 1}">${token}</span>`
  })
  return { html, words }
}

/** Texto puro (sem nenhuma marcação) – usado para copiar, compartilhar e buscar */
export function verseToPlain(text) {
  if (!text) return ''
  const t = normalizeVersionTags(removeFootnotes(text))
    .replace(/<n>.*?<\/n>/g, ' ')
    .replace(/<sc>(.*?)<\/sc>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
  return normalizeSpaces(t)
}

/**
 * Versículo entre aspas para a notificação: "“No princípio…”". Um versículo
 * pode ter só o fim ou só o começo de uma fala ("…a designei.”"); essas aspas
 * soltas saem. Uma fala completa no meio vira ‘…’, para não repetir as de fora.
 */
export function quoteVerse(text) {
  const chars = [...(text || '').trim()]
  const open = []
  const drop = new Set()
  chars.forEach((char, index) => {
    if (char === '“') open.push(index)
    else if (char === '”') {
      if (open.length) open.pop()
      else drop.add(index)
    }
  })
  open.forEach(index => drop.add(index))
  let result = chars.filter((_, index) => !drop.has(index)).join('').trim()
  result = result.charAt(0).toUpperCase() + result.slice(1)
  if (/^“[^“”]*”[.!?]?$/.test(result)) return result
  return `“${result.replace(/“/g, '‘').replace(/”/g, '’')}”`
}

/** Remove acentos e caixa para comparação */
export function normalizeForSearch(text) {
  return (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Destaca um termo (sem diferenciar acentos/caixa) apenas nos trechos de texto do HTML */
function highlightHtml(html, term) {
  const needle = normalizeForSearch(term)
  if (!needle) return html
  return html.replace(/(^|>)([^<]+)/g, (full, prefix, segment) => {
    const normalized = normalizeForSearch(segment)
    if (normalized.length !== segment.length) return full
    let out = ''
    let from = 0
    let idx
    while ((idx = normalized.indexOf(needle, from)) !== -1) {
      out += segment.slice(from, idx) + '<mark class="search-mark">' + segment.slice(idx, idx + needle.length) + '</mark>'
      from = idx + needle.length
    }
    return prefix + out + segment.slice(from)
  })
}

/**
 * Títulos de seção: separa o título das referências cruzadas (<x>).
 * @returns {{ title: string, refs: string[] }}
 */
export function parseStoryTitle(raw, books = []) {
  const refs = []
  const title = normalizeSpaces(
    raw
      .replace(/<x>(.*?)<\/x>/g, (_, ref) => {
        refs.push(formatCrossRef(ref, books))
        return ''
      })
      .replace(/<[^>]+>/g, '')
      .replace(/\(\s*[,;\s]*\)/g, '')
      .replace(/^[,;\s]+|[,;\s]+$/g, '')
  )
  return { title, refs }
}

function formatCrossRef(ref, books) {
  const [bookNumber, ...rest] = ref.trim().split(' ')
  const book = books.find(b => b.book_number === Number(bookNumber))
  return `${book ? book.short_name : bookNumber} ${rest.join(' ')}`.trim()
}

/** Agrupa versículos em referência compacta: [1,2,3,5] → "1-3, 5" */
export function versesReference(verses, separator = ', ') {
  const numbers = [...new Set(verses.map(v => v.verse))].sort((a, b) => a - b)
  const groups = []
  for (const n of numbers) {
    const group = groups[groups.length - 1]
    if (group && n === group[group.length - 1] + 1) group.push(n)
    else groups.push([n])
  }
  return groups.map(g => (g.length > 1 ? `${g[0]}-${g[g.length - 1]}` : `${g[0]}`)).join(separator)
}

/** "1-3,5" → Set {1, 2, 3, 5} (usado nos endereços /bible/livro/cap/versículos) */
export function parseVerseList(raw) {
  const numbers = new Set()
  for (const part of String(raw || '').split(',').map(p => p.trim()).filter(Boolean)) {
    const [start, end] = part.split('-').map(Number)
    if (!Number.isInteger(start) || start < 1) continue
    const last = Number.isInteger(end) && end >= start ? Math.min(end, start + 200) : start
    for (let n = start; n <= last; n++) numbers.add(n)
  }
  return numbers
}

/**
 * Versículos de um capítulo citados em "1-3,5". Quando a versão junta o versículo
 * com o anterior (Rm 1.4 na NTLH) ou o capítulo tem um a menos (2Co 13.14 na ARA),
 * vem o anterior, que traz o texto.
 */
export function pickVerses(list, raw) {
  const filled = list.filter(v => v.text)
  const last = Math.max(0, ...list.map(v => v.verse))
  const picked = new Set()
  for (const number of parseVerseList(raw)) {
    if (number > last + 1) continue
    const verse = filled.filter(v => v.verse <= number).at(-1)
    if (verse) picked.add(verse)
  }
  return filled.filter(v => picked.has(v))
}
