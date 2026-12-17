'use strict'
function diffRecords([a, b]) {
  const index = new Map(),
    preview = []
  const key = (r) =>
    JSON.stringify([r.pid, r.ppid, r.name, Object.entries(r.fields).sort(([x], [y]) => x.localeCompare(y))])
  for (const r of a) {
    const k = key(r)
    if (!index.has(k)) index.set(k, [])
    index.get(k).push(r)
  }
  let common = 0
  for (const r of b) {
    const pool = index.get(key(r))
    if (pool?.length) {
      pool.pop()
      common++
    } else if (preview.length < 100) preview.push('B #' + r.row + ' ' + r.raw)
  }
  for (const pool of index.values())
    for (const r of pool) if (preview.length < 100) preview.push('A #' + r.row + ' ' + r.raw)
  return { common, left: a.length - common, right: b.length - common, preview }
}
