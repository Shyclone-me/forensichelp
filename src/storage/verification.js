'use strict'
function recordFrom(store, key) {
  return new Promise((ok, fail) => {
    const req = db.transaction(store).objectStore(store).get(key)
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
}
const original = (f, c = C) => recordFrom('originals', [c.id, f.sha256])
const artifact = (f, c = C) => recordFrom('artifacts', [c.id, f.id])
async function verifyFile(f, c = C) {
  const blob = await original(f, c)
  if (!blob) throw Error('Missing original for ' + f.label)
  const digest = await job('hash', { blob })
  if (f.sha256 !== digest.sha256 || f.md5 !== digest.md5 || f.size !== digest.size)
    throw Error('Digest mismatch. Export blocked for ' + f.label)
  return blob
}
async function verifiedExport(files, action) {
  const c = C,
    scope = cap,
    seen = new Map()
  for (const f of files) {
    if (!seen.has(f.sha256)) seen.set(f.sha256, await verifyFile(f, c))
    else if (f.md5 !== files.find((x) => x.sha256 === f.sha256).md5 || seen.get(f.sha256).size !== f.size)
      throw Error('Inconsistent duplicate metadata')
    f.verified = 'Match · ' + new Date().toISOString()
  }
  if (C !== c || cap !== scope) throw Error('Capture changed. Export cancelled.')
  await persist(action, files.map((x) => x.id).join(', '))
  if (C !== c || cap !== scope) throw Error('Capture changed. Export cancelled.')
  return seen
}
