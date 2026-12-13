/**
 * Pós-build do service worker:
 *  1. Injeta o script de migração (public/sw-migrate.js) no sw.js gerado, para o
 *     novo service worker substituir o PWA antigo (Nuxt 2), que não tem botão
 *     de atualizar.
 *  2. Confere se todos os arquivos do precache existem na saída. Se um único
 *     endereço der 404, o navegador descarta o service worker novo e o app fica
 *     preso na versão antiga — então o build falha aqui em vez de em produção.
 *
 * Funciona no build local (.output/public) e na Vercel (.vercel/output/static).
 */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const IMPORT = "importScripts('/sw-migrate.js');\n"
const outputs = ['.vercel/output/static', '.output/public']

/** Como um servidor estático (Vercel) resolve o endereço */
const resolves = (root, url) => {
  const path = decodeURIComponent(url.split('?')[0]).replace(/^\//, '')
  const file = join(root, path)
  if (path === '') return existsSync(join(root, 'index.html'))
  if (existsSync(file) && statSync(file).isFile()) return true
  return existsSync(join(file, 'index.html'))
}

let patched = 0
for (const root of outputs) {
  const sw = join(root, 'sw.js')
  if (!existsSync(sw)) continue

  let source = readFileSync(sw, 'utf8')
  if (!source.startsWith(IMPORT)) source = IMPORT + source
  writeFileSync(sw, source)
  patched++

  const urls = [...source.matchAll(/url:\s*[`"']([^`"']+)[`"']/g)].map(m => m[1])
  const missing = urls.filter(url => !resolves(root, url))
  if (!existsSync(join(root, 'sw-migrate.js'))) missing.push('sw-migrate.js')

  if (missing.length) {
    console.error(`[patch-sw] ${sw}: arquivos do precache não encontrados: ${missing.join(', ')}`)
    process.exit(1)
  }
  console.log(`[patch-sw] ${sw} atualizado (${urls.length} arquivos no precache conferidos)`)
}

if (!patched) {
  console.error('[patch-sw] Nenhum sw.js encontrado para atualizar')
  process.exit(1)
}
