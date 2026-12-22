// node build-thumbs.mjs · Optional offline rebuild. cwebp 1.6.0, one process at a time.
// Keep every plate intact. The original SVG's width, height and viewBox stay in source units.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const assets = new URL('assets/', import.meta.url)
const source = process.argv[2] ? new URL(process.argv[2].replace(/\/?$/, '/'), import.meta.url) : assets
const sheets = [
  ['moonrise', 1254, 1254, 969],
  ['shores', 1254, 1254, 969],
  ['rendezvous', 1672, 941, 1027],
  ['moon', 1672, 941, 828],
]
mkdirSync(assets, { recursive: true })
for (const [name, width, height, target] of sheets) {
  const image = new URL(name + '.png', source)
  const png = readFileSync(image)
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  assert.equal(png.readUInt32BE(16), width)
  assert.equal(png.readUInt32BE(20), height)
  const data = execFileSync('cwebp', [
    '-quiet', '-q', '78', '-resize', String(target), '0', '-m', '6', '-sharp_yuv', '-metadata', 'none',
    fileURLToPath(image), '-o', '-',
  ])
  assert.equal(data.toString('ascii', 8, 12), 'WEBP')
  const output = 'thumb-' + name + '.webp'
  writeFileSync(new URL(output, assets), data)
  console.log(output, data.length)
}
