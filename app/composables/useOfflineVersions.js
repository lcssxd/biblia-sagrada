import books from '~/assets/json/books.json'
import db from '~/assets/json/db.json'

/**
 * Download das versões para ler sem internet.
 * Os arquivos vão para o mesmo cache que o service worker usa para os textos
 * ("bible-data"), então ele os serve direto quando não há conexão.
 */
const CACHE = 'bible-data'
const CONCURRENCY = 6

const filesOf = version => [
  `/data/versions/${version}/index.json`,
  ...books.map(book => `/data/versions/${version}/${book.book_number}.json`)
]

// Estado compartilhado entre as telas
const state = reactive(Object.fromEntries(db.versions.map(v => [v.abbrev, { saved: 0, total: filesOf(v.abbrev).length, downloading: false }])))

const supported = () => typeof window !== 'undefined' && 'caches' in window

async function refresh() {
  if (!supported()) return
  const cache = await caches.open(CACHE)
  const saved = new Set((await cache.keys()).map(request => new URL(request.url).pathname))
  for (const version of Object.keys(state)) {
    state[version].saved = filesOf(version).filter(file => saved.has(file)).length
  }
}

async function download(version) {
  const item = state[version]
  if (!supported() || !item || item.downloading) return false
  item.downloading = true
  try {
    const cache = await caches.open(CACHE)
    const saved = new Set((await cache.keys()).map(request => new URL(request.url).pathname))
    const queue = filesOf(version).filter(file => !saved.has(file))
    item.saved = item.total - queue.length

    const worker = async () => {
      while (queue.length) {
        const file = queue.shift()
        await cache.add(file)
        item.saved++
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker))
    return true
  } catch (error) {
    console.error('Erro ao baixar a versão:', error)
    await refresh()
    return false
  } finally {
    item.downloading = false
  }
}

async function remove(version) {
  if (!supported()) return
  const cache = await caches.open(CACHE)
  await Promise.all(filesOf(version).map(file => cache.delete(file)))
  await refresh()
}

export function useOfflineVersions() {
  return { state, supported: supported(), refresh, download, remove }
}
