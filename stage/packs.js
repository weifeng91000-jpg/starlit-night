// All 3D assets use the same on-disk envelope. A u32 little-endian length
// and padded JSON descriptor precede the packed attributes, all under gzip.
// Reuse concurrent IO, never renderer objects. The wardrobe owns its own
// short-lived body cache and evicts it explicitly when the scene changes.
const pending = new Map()
async function read(url, label) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(label + '加载失败')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const bytes = await new Response(stream).arrayBuffer()
  const length = bytes.byteLength >= 4 && new DataView(bytes).getUint32(0, true)
  if (!length || length > bytes.byteLength - 4) throw new Error(label + '资源头不完整')
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, length)))
  return { bytes, offset: length + 4, meta }
}
export function packet(file, label) {
  const url = window.media?.[file] || 'assets/' + file
  if (!pending.has(url)) pending.set(url, read(url, label).finally(() => pending.delete(url)))
  return pending.get(url)
}
