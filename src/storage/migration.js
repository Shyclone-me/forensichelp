'use strict'
async function migrateCase(c) {
  if (c.storageVersion === 2) return
  const list = []
  for (const old of c.files) {
    const f = await stageSource(
      { id: old.id, cap: old.cap, label: old.label, bytes: old.bytes },
      old.meta || {},
      old,
    )
    // Reparse previously unsupported outputs, including legacy sources with zero records.
    if (old.records.length !== f.records.length || old.records.some((r, i) => f.records[i].row !== r.row)) {
      const positions = new Map()
      f.records.forEach((r, i) => positions.set(r.row, positions.has(r.row) ? null : i))
      const moved = []
      for (const [key, entry] of Object.entries(c.annotations)) {
        if (!key.startsWith(f.id + '.')) continue
        const match = /^(\d+)(.*)$/.exec(key.slice(f.id.length + 1))
        if (!match) continue
        const row = old.records[Number(match[1])]?.row
        const index = positions.get(row)
        const next = index == null ? 'legacy.' + match[1] : String(index)
        moved.push([f.id + '.' + next + match[2], entry])
        delete c.annotations[key]
      }
      for (const [k, a] of moved) c.annotations[k] = a
      f.warnings.push(
        'Reparsed legacy source. Check row annotations. Unmatched historical entries are listed separately.',
      )
    }
    list.push(f)
  }
  c.files = list
  c.storageVersion = 2
  c.audit = []
  c.captures.forEach((x, i) => {
    x.machine ||= 'Legacy machine ' + (i + 1)
  })
  c.fixture ??= false
  for (const r of presets) if (!c.rules.some((x) => x.id === r.id)) c.rules.push(structuredClone(r))
  await commitCase(c, 'Verified original bytes and migrated case', c.id, c.captures[0].id)
}
