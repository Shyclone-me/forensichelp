'use strict'
async function stageSource(f, meta, expected = null) {
  const incoming = f.blob || new Blob([f.bytes])
  const parsed = await job('parse', { blob: incoming, meta })
  // Materialize a private snapshot before the external file can change.
  const blob = incoming instanceof File ? await new Response(incoming.stream()).blob() : incoming
  const check = await job('hash', { blob })
  if (['sha256', 'md5'].some((k) => parsed[k] !== check[k] || (expected && expected[k] !== check[k])))
    throw Error('Digest mismatch. Import rejected.')
  return { ...f, ...parsed, meta, blob, verified: 'Match · ' + new Date().toISOString() }
}
async function hydrate(c, scope) {
  for (const f of c.files) {
    if (f.cap !== scope) {
      delete f.records
      delete f.review
      delete f.warnings
      delete f.extra
    } else if (!f.records) {
      const rows = await artifact(f, c)
      if (!rows) throw Error('Missing record store. Restore from a verified archive.')
      Object.assign(f, rows)
    }
  }
}
