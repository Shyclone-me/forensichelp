'use strict'
function commitCase(c, action, ref = '', scope = cap, newCase = false) {
  const batch = ++saveSequence
  const revision = c.revision
  noteAction(c, action, ref, scope)
  const staged = c.files.map((f) => ({
    f,
    blob: f.blob || (f.bytes ? new Blob([f.bytes]) : null),
    update: !!(f.blob || f.bytes || f.dirty),
  }))
  for (const { f, blob } of staged)
    if (blob) {
      f.size = blob.size
      f.verified ??= 'Match · ' + new Date().toISOString()
    }
  const snapshot = { ...c, files: c.files.map(inventoryItem) }
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['cases', 'originals', 'artifacts'], 'readwrite')
    const cases = transaction.objectStore('cases'),
      originals = transaction.objectStore('originals'),
      artifacts = transaction.objectStore('artifacts')
    const req = cases.get(c.id)
    req.onsuccess = () => {
      const previous = req.result
      if ((newCase && previous) || (!newCase && previous?.revision !== revision)) {
        transaction.abort()
        return
      }
      const files = previous?.files || []
      const existing = new Set(files.filter((f) => !f.bytes).map((f) => f.sha256))
      for (const { f, blob, update } of staged) {
        if (blob && !existing.has(f.sha256)) {
          originals.add(blob, [c.id, f.sha256])
          existing.add(f.sha256)
        }
        if (update)
          artifacts.put({ records: f.records, warnings: f.warnings, extra: f.extra, review: f.review }, [
            c.id,
            f.id,
          ])
      }
      for (const old of files) {
        if (!snapshot.files.some((f) => f.id === old.id)) artifacts.delete([c.id, old.id])
        if (!snapshot.files.some((f) => f.sha256 === old.sha256)) originals.delete([c.id, old.sha256])
      }
      snapshot.revision = uuid()
      cases.put(snapshot)
    }
    transaction.oncomplete = () => {
      c.revision = snapshot.revision
      for (const { f } of staged) {
        Object.assign(f, inventoryItem(f))
        delete f.bytes
        delete f.blob
        delete f.dirty
      }
      resolve(batch)
    }
    transaction.onabort = () =>
      reject(transaction.error || Error('Case changed in another tab. Reload before editing.'))
  })
}
let saveSequence = 0
function removeStores(c) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(['cases', 'originals', 'artifacts'], 'readwrite')
    if (!c) for (const name of t.objectStoreNames) t.objectStore(name).clear()
    else {
      t.objectStore('cases').delete(c.id)
      for (const f of c.files) {
        t.objectStore('originals').delete([c.id, f.sha256])
        t.objectStore('artifacts').delete([c.id, f.id])
      }
    }
    t.oncomplete = resolve
    t.onabort = () => reject(t.error)
  })
}
