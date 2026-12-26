/** Função da Vercel: a página de um link com a prévia certa. Só os robôs de prévia chegam aqui. */
import { readFile } from 'node:fs/promises'
import { applyMeta, createLinkMeta } from './meta.js'

const read = path => readFile(new URL(`../../${path}`, import.meta.url), 'utf8')
const readJson = async path => JSON.parse(await read(path))
const { site, version, books } = await readJson('preview.json')
const template = await read('200.html')

const linkMeta = createLinkMeta({
  books,
  version,
  readBook: number => readJson(`data/versions/${version}/${number}.json`),
  readWork: id => readJson(`data/library/${id}.json`)
})

export default async function handler(request, response) {
  const path = new URL(request.url, site).searchParams.get('path') || '/'
  const url = new URL(site)
  url.pathname = path
  const html = applyMeta(template, await linkMeta(url.pathname), url.href)
  response.setHeader('content-type', 'text/html; charset=utf-8')
  response.setHeader('cache-control', 'public, max-age=0, s-maxage=86400')
  response.end(html)
}
