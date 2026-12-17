'use strict'
function tx(mode, fn) {
  return new Promise((ok, fail) => {
    const transaction = db.transaction('cases', mode),
      req = fn(transaction.objectStore('cases'))
    transaction.oncomplete = () => ok(req.result)
    transaction.onabort = () => fail(transaction.error || Error('Storage unavailable'))
  })
}
const pendingWrites = new WeakMap()
async function persist(action = 'Saved case', ref = '') {
  const c = C,
    scope = cap
  // Serialize same-tab writes, but reject stale copies from other tabs.
  const write = (pendingWrites.get(c) || Promise.resolve()).then(() => commitCase(c, action, ref, scope))
  pendingWrites.set(c, write)
  try {
    await write
  } catch (err) {
    notice('Save failed. Reload this case before editing again. ' + err.message)
    throw err
  }
}
