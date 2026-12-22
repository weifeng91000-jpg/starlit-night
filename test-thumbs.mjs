// node test-thumbs.mjs · No image decoder, network, browser, or rebuild required.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const read = name => readFileSync(new URL(name, import.meta.url))
const W = runInNewContext(read('tryst.js').toString() + '\nWardrobe')
const files = new Map()
let slots = 0
for (const id of [1, 2, 3]) for (const look of W.keys(id)) {
  function inspect(variant) {
    const requests = []
    const html = W.picture(file => {
      requests.push(file)
      return 'blob:scene-' + file
    }, id, look, variant)
    assert.equal(requests.length, 1, 'A preview must not also materialize its original')
    assert.ok(html.includes('href="blob:scene-' + requests[0] + '"'))
    const box = html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
    const size = html.match(/<image [^>]*width="(\d+)" height="(\d+)"/).slice(1).map(Number)
    return {box, size, file: requests[0], html}
  }
  const original = inspect('full'), thumb = inspect('thumb')
  assert.match(original.file, /\.png$/)
  for (const variant of ['portrait', 'wide', 'cutin']) {
    assert.equal(inspect(variant).file, original.file)
  }
  for (const studio of [false, true]) {
    assert.doesNotMatch(W.scenery(x => x, id, look, studio), /thumb-/)
  }
  assert.equal(thumb.file, 'thumb-' + original.file.replace('.png', '.webp'))
  assert.deepEqual(thumb.size, original.size)
  assert.match(thumb.html, /preserveAspectRatio="xMidYMin slice"/)
  const [x, y, side, h] = thumb.box
  const [left, top, w, height] = original.box
  assert.equal(side, h)
  assert.ok(x >= left && y >= top && x + side <= left + w && y + h <= top + height)
  if (!files.has(thumb.file)) {
    const webp = read('assets/' + thumb.file)
    assert.equal(webp.toString('ascii', 0, 4), 'RIFF')
    assert.equal(webp.readUInt32LE(4) + 8, webp.length)
    assert.equal(webp.toString('ascii', 8, 16), 'WEBPVP8 ')
    files.set(thumb.file, {w: webp.readUInt16LE(26) & 16383, h: webp.readUInt16LE(28) & 16383, size: webp.length})
  }
  const cached = files.get(thumb.file)
  const [ow, oh] = original.size
  assert.ok(cached.w < ow && cached.h < oh)
  assert.ok(Math.abs(cached.w * oh / ow - cached.h) < 1, 'cwebp must preserve the full sheet aspect ratio')
  assert.ok(side * cached.w / ow >= 188, 'Keep at least 2x the 94 CSS px portrait')
  slots++
}
console.log('头像缓存通过，' + slots + ' 套服装共享 ' + files.size + ' 张整幅预览，共 ' +
  [...files.values()].reduce((total, f) => total + f.size, 0) + ' 字节。大图仍用原画。')
