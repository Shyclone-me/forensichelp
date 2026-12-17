'use strict'
async function start() {
  db = await new Promise((ok, fail) => {
    const req = indexedDB.open('shy-workbench', 2)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('cases'))
        req.result.createObjectStore('cases', { keyPath: 'id' })
      req.result.createObjectStore('originals')
      req.result.createObjectStore('artifacts')
    }
    req.onblocked = () =>
      (view.textContent = 'Close other SHY tabs to complete the local database upgrade.')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  db.onversionchange = () => db.close()
  const ids = await tx('readonly', (s) => s.getAllKeys())
  if (!ids.length) {
    C = fresh('My investigation')
    await persist()
    ids.push(C.id)
  }
  const last = localStorage.getItem('shy-current')
  await load(ids.includes(last) ? last : ids[0])
}
