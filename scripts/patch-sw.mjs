/**
 * Injeta o script de migração (public/sw-migrate.js) no service worker gerado.
 * Ele faz o novo service worker substituir o PWA antigo (Nuxt 2), que não
 * tem botão de atualizar. Funciona tanto no build local (.output) quanto na
 * Vercel (.vercel/output).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const IMPORT = "importScripts('/sw-migrate.js');\n"
const candidates = ['.vercel/output/static/sw.js', '.output/public/sw.js']

let patched = 0
for (const file of candidates) {
  if (!existsSync(file)) continue
  const source = readFileSync(file, 'utf8')
  if (!source.startsWith(IMPORT)) writeFileSync(file, IMPORT + source)
  patched++
  console.log(`[patch-sw] ${file} atualizado`)
}

if (!patched) {
  console.error('[patch-sw] Nenhum sw.js encontrado para atualizar')
  process.exit(1)
}
