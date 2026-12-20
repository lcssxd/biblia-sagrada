import { defineStore } from 'pinia'
import db from '~/assets/json/db.json'
import { bestStreak, currentStreak, dayKey, daysInYear, isDayKey, weekStreak } from '~/utils/readingStreak'

const validVersions = db.versions.map(v => v.abbrev)
const validThemes = db.themes.map(t => t.id)
const validFontsFamily = db.fontsFamily.map(f => f.id)
const validLineHeights = db.lineHeights.map(l => l.id)
const validMarkColors = db.markColors.map(c => c.id)

const THEME_COLORS = {
  light: '#d1d5db',
  dark: '#374151',
  old: '#916442'
}

const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)')

/** Tema que de fato vai para a tela ("auto" segue o celular) */
const resolveTheme = theme => (theme === 'auto' ? (darkQuery()?.matches ? 'dark' : 'light') : theme)

const verseKey = v => `${v.book_number}:${v.chapter}:${v.verse}`

const readJSON = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return value ?? fallback
  } catch {
    return fallback
  }
}

const sameVerse = (a, b) =>
  a?.book_number === b?.book_number && a?.chapter === b?.chapter && a?.verse === b?.verse

export const useBibleStore = defineStore('bible', {
  state: () => ({
    version: 'ARA',
    theme: 'dark',
    fontSize: 18,
    fontSizeMin: 12,
    fontSizeMax: 30,
    fontFamily: 'auto',
    book: null,
    chapter: null,
    favoriteVerses: [],
    installAppButton: true,
    booksLayout: 'list',
    // Leitura
    lineHeight: 'normal',
    justify: false,
    paragraphMode: false,
    keepAwake: false,
    // Narração (a voz é a do aparelho; vazio = automática)
    speechVoice: '',
    speechRate: 0.95,
    speechContinuous: true,
    narrating: false, // não é salvo: mantém a tela ligada enquanto narra
    // Dia atual em Brasília; atualizado pelo layout quando o dia vira
    today: dayKey(),
    // Dias em que o versículo do dia foi lido ("AAAA-MM-DD")
    readingDays: [],
    // Lembrete diário (notificação)
    reminderEnabled: false,
    reminderTime: '08:00',
    reminderSilent: false,
    // Marcações: "livro:cap:versículo" → { color, note }
    marks: {}
  }),

  getters: {
    readToday: state => state.readingDays.includes(state.today),
    streak: state => currentStreak(state.readingDays, state.today),
    bestStreak: state => bestStreak(state.readingDays),
    weekStreak: state => weekStreak(state.readingDays, state.today),
    daysThisYear: state => daysInYear(state.readingDays, state.today),
    /** Tema aplicado na tela ("auto" vira claro ou escuro) */
    appliedTheme: state => resolveTheme(state.theme),
    lineHeightValue: state => (db.lineHeights.find(l => l.id === state.lineHeight) || db.lineHeights[1]).value,
    /** Lista de marcações em ordem bíblica */
    markedVerses: state =>
      Object.entries(state.marks)
        .map(([key, mark]) => {
          const [book_number, chapter, verse] = key.split(':').map(Number)
          return { book_number, chapter, verse, ...mark }
        })
        .sort((a, b) => a.book_number - b.book_number || a.chapter - b.chapter || a.verse - b.verse)
  },

  actions: {
    /** Carrega todas as preferências salvas no localStorage */
    hydrate() {
      const version = localStorage.getItem('version')
      this.setVersion(validVersions.includes(version) ? version : validVersions[0])

      const theme = localStorage.getItem('theme')
      this.setTheme(validThemes.includes(theme) ? theme : validThemes[0])

      const fontSize = parseInt(localStorage.getItem('fontSize'), 10)
      this.setFontSize(isNaN(fontSize) ? this.fontSize : fontSize)

      const fontFamily = localStorage.getItem('fontFamily')
      this.setFontFamily(validFontsFamily.includes(fontFamily) ? fontFamily : validFontsFamily[0])

      this.book = readJSON('book', null)
      const chapter = Number(localStorage.getItem('chapter'))
      this.chapter = chapter > 0 ? chapter : null

      this.booksLayout = localStorage.getItem('booksLayout') === 'grid' ? 'grid' : 'list'

      const lineHeight = localStorage.getItem('lineHeight')
      this.lineHeight = validLineHeights.includes(lineHeight) ? lineHeight : 'normal'
      this.justify = localStorage.getItem('justify') === 'true'
      this.paragraphMode = localStorage.getItem('paragraphMode') === 'true'
      this.keepAwake = localStorage.getItem('keepAwake') === 'true'
      this.speechVoice = localStorage.getItem('speechVoice') || ''
      this.setSpeechRate(localStorage.getItem('speechRate') || 0.95)
      this.speechContinuous = localStorage.getItem('speechContinuous') !== 'false'

      const readingDays = readJSON('readingDays', [])
      this.setReadingDays(Array.isArray(readingDays) ? readingDays : [])
      this.reminderEnabled = localStorage.getItem('reminderEnabled') === 'true'
      this.setReminderTime(localStorage.getItem('reminderTime') || '08:00')
      this.reminderSilent = localStorage.getItem('reminderSilent') === 'true'

      const marks = readJSON('marks', {})
      this.setMarks(marks && typeof marks === 'object' && !Array.isArray(marks) ? marks : {})

      // Tema automático acompanha a troca de claro/escuro do celular
      darkQuery()?.addEventListener?.('change', () => {
        if (this.theme === 'auto') this.setTheme('auto')
      })

      const favorites = readJSON('favoriteVerses', [])
      this.favoriteVerses = Array.isArray(favorites) ? favorites : []
    },

    setVersion(payload) {
      if (!validVersions.includes(payload)) return
      this.version = payload
      localStorage.setItem('version', payload)
    },

    setTheme(payload) {
      if (!validThemes.includes(payload)) return
      const applied = resolveTheme(payload)
      const root = document.documentElement
      validThemes.forEach(theme => root.classList.remove(theme))
      if (applied !== 'light') root.classList.add(applied)

      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', THEME_COLORS[applied] || THEME_COLORS.light)

      this.theme = payload
      localStorage.setItem('theme', payload)
    },

    setFontSize(payload) {
      let fontSize = Number(payload)
      if (isNaN(fontSize)) fontSize = this.fontSizeMin
      fontSize = Math.min(Math.max(fontSize, this.fontSizeMin), this.fontSizeMax)
      this.fontSize = fontSize
      localStorage.setItem('fontSize', String(fontSize))
    },

    /** Livros em lista ('list') ou em grade ('grid') */
    setBooksLayout(payload) {
      this.booksLayout = payload === 'grid' ? 'grid' : 'list'
      localStorage.setItem('booksLayout', this.booksLayout)
    },

    setFontFamily(payload) {
      if (!validFontsFamily.includes(payload)) return
      this.fontFamily = payload
      localStorage.setItem('fontFamily', payload)
    },

    setLineHeight(payload) {
      if (!validLineHeights.includes(payload)) return
      this.lineHeight = payload
      localStorage.setItem('lineHeight', payload)
    },

    setJustify(payload) {
      this.justify = Boolean(payload)
      localStorage.setItem('justify', String(this.justify))
    },

    /** Guarda os dias lidos (sem repetir, em ordem, até 2 anos) */
    setReadingDays(days) {
      this.readingDays = [...new Set(days.filter(isDayKey))].sort().slice(-730)
      localStorage.setItem('readingDays', JSON.stringify(this.readingDays))
    },

    refreshToday() {
      this.today = dayKey()
    },

    /** Registra a leitura de hoje; devolve true se foi a primeira do dia */
    markReadToday() {
      this.refreshToday()
      if (this.readToday) return false
      this.setReadingDays([...this.readingDays, this.today])
      return true
    },

    setReminderEnabled(payload) {
      this.reminderEnabled = Boolean(payload)
      localStorage.setItem('reminderEnabled', String(this.reminderEnabled))
    },

    setReminderTime(payload) {
      this.reminderTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(payload) ? payload : '08:00'
      localStorage.setItem('reminderTime', this.reminderTime)
    },

    setReminderSilent(payload) {
      this.reminderSilent = Boolean(payload)
      localStorage.setItem('reminderSilent', String(this.reminderSilent))
    },

    setSpeechVoice(payload) {
      this.speechVoice = String(payload || '')
      localStorage.setItem('speechVoice', this.speechVoice)
    },

    setSpeechRate(payload) {
      const rate = Number(payload)
      this.speechRate = rate >= 0.5 && rate <= 2 ? rate : 0.95
      localStorage.setItem('speechRate', String(this.speechRate))
    },

    setSpeechContinuous(payload) {
      this.speechContinuous = Boolean(payload)
      localStorage.setItem('speechContinuous', String(this.speechContinuous))
    },

    /** Manter a tela ligada enquanto o app estiver aberto */
    setKeepAwake(payload) {
      this.keepAwake = Boolean(payload)
      localStorage.setItem('keepAwake', String(this.keepAwake))
    },

    setParagraphMode(payload) {
      this.paragraphMode = Boolean(payload)
      localStorage.setItem('paragraphMode', String(this.paragraphMode))
    },

    /* ---------- Marcações (cor e anotação por versículo) ---------- */
    setMarks(payload) {
      const clean = {}
      for (const [key, mark] of Object.entries(payload || {})) {
        if (!/^\d+:\d+:\d+$/.test(key) || !mark) continue
        const color = validMarkColors.includes(mark.color) ? mark.color : null
        const note = typeof mark.note === 'string' ? mark.note.trim().slice(0, 2000) : ''
        if (color || note) clean[key] = { ...(color && { color }), ...(note && { note }) }
      }
      this.marks = clean
      localStorage.setItem('marks', JSON.stringify(clean))
    },

    markOf(verse) {
      return this.marks[verseKey(verse)] || null
    },

    /** Aplica cor (null remove) a um ou mais versículos */
    setMarkColor(verses, color) {
      const marks = { ...this.marks }
      for (const verse of [].concat(verses)) {
        const key = verseKey(verse)
        marks[key] = { ...marks[key], color: validMarkColors.includes(color) ? color : null }
      }
      this.setMarks(marks)
    },

    /** Anotação ('' remove) de um ou mais versículos */
    setMarkNote(verses, note) {
      const marks = { ...this.marks }
      for (const verse of [].concat(verses)) {
        const key = verseKey(verse)
        marks[key] = { ...marks[key], note }
      }
      this.setMarks(marks)
    },

    setBook(payload) {
      this.book = payload
      localStorage.setItem('book', JSON.stringify(payload))
    },

    setChapter(payload) {
      this.chapter = payload
      localStorage.setItem('chapter', payload ? String(payload) : '')
    },

    setFavoriteVerses(payload) {
      this.favoriteVerses = Array.isArray(payload) ? payload : []
      localStorage.setItem('favoriteVerses', JSON.stringify(this.favoriteVerses))
    },

    setInstallButton(payload) {
      this.installAppButton = payload
    },

    isFavorite(verse) {
      return this.favoriteVerses.some(favorite => sameVerse(favorite, verse))
    },

    toggleFavoriteVerse(verseItem) {
      const updated = [...this.favoriteVerses]
      const toggle = item => {
        const index = updated.findIndex(favorite => sameVerse(favorite, item))
        if (index === -1) {
          updated.push({ book_number: item.book_number, chapter: item.chapter, verse: item.verse })
        } else {
          updated.splice(index, 1)
        }
      }
      Array.isArray(verseItem) ? verseItem.forEach(toggle) : toggle(verseItem)
      this.setFavoriteVerses(updated)
    }
  }
})
