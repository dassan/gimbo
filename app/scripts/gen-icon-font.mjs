// Regenera o subconjunto da Material Symbols usado pela v2 (`npm run icons`). Precisa de rede: a
// API do Google Fonts devolve um woff2 só com os ícones pedidos em `icon_names`, mantendo o eixo
// FILL. O app não fala com o Google — o arquivo é baixado aqui e servido por ele.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('..', import.meta.url)
const source = readFileSync(new URL('src/v2/ui/iconNames.ts', root), 'utf-8')
const list = source.slice(source.indexOf('['), source.indexOf(']'))
const names = [...list.matchAll(/'([a-z0-9_]+)'/g)].map((match) => match[1]).sort()

const userAgent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140 Safari/537.36'

async function download(url) {
  const response = await fetch(url, { headers: { 'User-Agent': userAgent } })
  if (!response.ok) throw new Error(`${response.status} em ${url}`)
  return response
}

const css = await download(
  'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0' +
    `&icon_names=${names.join(',')}&display=block`
).then((response) => response.text())

const fontUrl = css.match(/url\((https:[^)]+)\) format\('woff2'\)/)?.[1]
if (!fontUrl) throw new Error(`CSS sem woff2:\n${css}`)

const font = Buffer.from(await (await download(fontUrl)).arrayBuffer())
writeFileSync(new URL('public/fonts/material-symbols-subset.woff2', root), font)

const manifest = { sha256: createHash('sha256').update(font).digest('hex'), icons: names }
writeFileSync(
  new URL('src/v2/ui/iconFont.manifest.json', root),
  `${JSON.stringify(manifest, null, 2)}\n`
)
process.stdout.write(`${names.length} ícones, ${font.length} bytes\n`)
