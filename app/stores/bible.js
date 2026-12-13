import { defineStore } from 'pinia'
import db from '~/assets/json/db.json'

const validVersions = db.versions.map(v => v.abbrev)
const validThemes = db.themes.map(t => t.id)
const validFontsFamily = db.fontsFamily.map(f => f.id)

const THEME_COLORS = {
  light: '#d1d5db',
  dark: '#374151',
  old: '#916442'
}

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
    searchVerse: [],
    installAppButton: true,
    booksLayout: 'list'
  }),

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
      const root = document.documentElement
      validThemes.forEach(theme => root.classList.remove(theme))
      if (payload !== 'light') root.classList.add(payload)

      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) meta.setAttribute('content', THEME_COLORS[payload] || THEME_COLORS.light)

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

    setSearchVerse(payload) {
      if (Array.isArray(payload) && payload.length === 0) {
        this.searchVerse = []
      } else {
        this.searchVerse.push(payload)
      }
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
    },

    /** Abre um versículo na tela da Bíblia (usado por busca, favoritos, etc.) */
    openVerse(book, verseItem) {
      this.setSearchVerse([])
      this.setBook(book)
      this.setChapter(verseItem.chapter)
      this.setSearchVerse(verseItem)
    }
  }
})
