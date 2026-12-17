'use strict'
// SHY-2 gzip frame. The four-byte manifest length is followed by UTF-8 JSON,
// then one byte-exact blob per distinct SHA-256 in first-occurrence order.
async function backup() {
  const c = C,
    blobs = await verifiedExport(c.files, 'Case archive export')
  const data = { ...c, files: c.files.map(inventoryItem) }
  const json = new TextEncoder().encode(JSON.stringify({ schema: 'SHY-2', data }))
  if (json.length > 67108864) throw Error('Case manifest exceeds 64 MiB.')
  const length = new Uint8Array(4)
  new DataView(length.buffer).setUint32(0, json.length)
  const framed = new Blob([length, json, ...blobs.values()])
  const packed = await new Response(framed.stream().pipeThrough(new CompressionStream('gzip'))).blob()
  save(packed, 'SHY-backup.shy.gz', 'application/gzip')
}
async function unpack(file) {
  const first = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (first[0] !== 31 || first[1] !== 139) return JSON.parse(await file.text())
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  let chunk = new Uint8Array()
  async function take(n) {
    const out = []
    while (n) {
      if (!chunk.length) {
        const { done, value } = await reader.read()
        if (done) throw Error('Truncated archive')
        chunk = value
      }
      const count = Math.min(n, chunk.length)
      out.push(chunk.subarray(0, count))
      chunk = chunk.subarray(count)
      n -= count
    }
    return new Blob(out)
  }
  try {
    const size = new DataView(await (await take(4)).arrayBuffer()).getUint32(0)
    if (size > 67108864) throw Error('Invalid manifest size')
    const doc = JSON.parse(await (await take(size)).text())
    if (doc.schema !== 'SHY-2') throw Error('Unknown compressed archive')
    const seen = new Map()
    for (const f of doc.data.files) {
      if (!Number.isSafeInteger(f.size) || f.size < 0) throw Error('Invalid file size')
      if (!seen.has(f.sha256)) seen.set(f.sha256, await take(f.size))
      f.blob = seen.get(f.sha256)
      if (f.blob.size !== f.size) throw Error('Inconsistent original size')
    }
    if (chunk.length || !(await reader.read()).done) throw Error('Unexpected trailing archive data')
    return doc
  } finally {
    await reader.cancel().catch(() => {})
  }
}
