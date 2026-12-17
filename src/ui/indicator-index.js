'use strict'
const types = [
  'IPv4',
  'IPv6',
  'Domain',
  'URL',
  'MD5',
  'SHA-1',
  'SHA-256',
  'File',
  'Path',
  'Process',
  'Module',
]
function iocRows() {
  const index = new Map()
  function add(type, value, sources = []) {
    if (!type || !value) return
    if (type === 'IPv6') {
      try {
        value = new URL('http://[' + value + ']/').hostname.slice(1, -1)
      } catch {}
    }
    const key = JSON.stringify([
      type,
      ['Domain', 'IPv6', 'SHA-1', 'SHA-256', 'MD5'].includes(type) ? value.toLowerCase() : value,
    ])
    if (!index.has(key)) index.set(key, { key, type, value, sources: [] })
    index.get(key).sources.push(...sources)
  }
  for (const r of C.iocs) add(r.type, r.value)
  for (const r of D.indicators) add(r.type, r.value, r.sources)
  for (const f of C.files) if (f.cap !== cap) for (const r of f.iocs || []) add(r.type, r.value, r.sources)
  for (const [k, a] of Object.entries(C.annotations))
    if (a.hash && [32, 40, 64].includes(a.hash.length))
      add({ 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256' }[a.hash.length], a.hash, [k])
  return [...index.values()].map((r) => ({
    ...r,
    sources: [...new Set(r.sources)],
    confidence: annotation(r.key).confidence || 'Unrated',
    category: annotation(r.key).category || 'Uncategorized',
    status: annotation(r.key).status || 'Observed',
  }))
}
async function ensureIndicators() {
  const t = token
  for (const f of C.files)
    if (f.cap !== cap && !f.iocs) {
      const { records } = await artifact(f)
      if (t !== token) return
      f.refs = records.map((r) => r.row)
      f.iocs = await job('indicators', [{ id: f.id, label: f.label, records }])
    }
  if (t !== token) return
  return true
}
