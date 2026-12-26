/**
 * Copia o app web gerado (npm run generate) para dentro do projeto Android.
 * O service worker fica de fora: no APK a atualização é pelo próprio aplicativo.
 * A imagem da prévia dos links também: só o site a usa.
 */
import { cpSync, existsSync, rmSync } from 'node:fs'
import { basename } from 'node:path'

const source = '.output/public'
const target = 'android/app/src/main/assets/www'
const skip = /^(sw(-[a-z-]+)?\.js|workbox-.*\.js|manifest\.webmanifest|404\.html|preview\.png)$/

if (!existsSync(`${source}/200.html`)) {
  console.error('[android] Falta o app web: rode "npm run generate" antes.')
  process.exit(1)
}
rmSync(target, { recursive: true, force: true })
cpSync(source, target, { recursive: true, filter: file => !skip.test(basename(file)) })
console.log(`[android] App web copiado para ${target}`)
