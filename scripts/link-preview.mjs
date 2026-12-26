/**
 * Pós-build, só na Vercel: prévia dos links compartilhados.
 * WhatsApp, Telegram, Facebook etc. não executam o app, então leriam sempre o
 * mesmo título. Para eles, /bible/… e /library/… passam por uma função que põe a
 * referência e o texto na página. As pessoas continuam recebendo o app estático.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const OUTPUT = '.vercel/output'
const SITE = 'https://biblia-sagrada-nuxt.vercel.app'
const VERSION = 'ARA' // versão inicial do app
const ROBOTS = 'WhatsApp/|facebookexternalhit|Facebot|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|SkypeUriPreview|Pinterestbot|redditbot|Mastodon|Bluesky'

if (!existsSync(join(OUTPUT, 'config.json'))) {
  console.log('[link-preview] Fora da Vercel: nada a fazer')
  process.exit(0)
}

const folder = join(OUTPUT, 'functions/api/link-preview.func')
const copy = (from, to = from) => {
  mkdirSync(dirname(join(folder, to)), { recursive: true })
  cpSync(from, join(folder, to), { recursive: true })
}
// Mesmas pastas do projeto, para os "import" valerem sem empacotar
copy('scripts/link-preview')
copy('app/utils/bibleText.js')
copy('app/composables/useLibrary.js')
copy(`public/data/versions/${VERSION}`, `data/versions/${VERSION}`)
copy('public/data/library', 'data/library')
copy(join(OUTPUT, 'static/200.html'), '200.html')
const books = JSON.parse(readFileSync('app/assets/json/books.json', 'utf8'))
writeFileSync(join(folder, 'preview.json'), JSON.stringify({ site: SITE, version: VERSION, books }))
writeFileSync(join(folder, 'package.json'), JSON.stringify({ type: 'module' }))
writeFileSync(join(folder, '.vc-config.json'), JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'scripts/link-preview/handler.js',
  launcherType: 'Nodejs'
}))

const file = join(OUTPUT, 'config.json')
const config = JSON.parse(readFileSync(file, 'utf8'))
const dest = '/api/link-preview?path=$1'
config.routes = [
  {
    src: '^(/(?:bible|library)/.+)$',
    has: [{ type: 'header', key: 'user-agent', value: `.*(?:${ROBOTS}).*` }],
    dest
  },
  ...(config.routes || []).filter(route => route.dest !== dest)
]
writeFileSync(file, JSON.stringify(config, null, 2))
console.log('[link-preview] Função e rota da prévia criadas')
