'use strict'
async function menus() {
  const list = await new Promise((ok, fail) => {
    const rows = [],
      req = db.transaction('cases').objectStore('cases').openCursor()
    req.onsuccess = () => {
      const c = req.result
      if (!c) return ok(rows)
      const { id, name, archived } = c.value
      rows.push({ id, name, archived })
      c.continue()
    }
    req.onerror = () => fail(req.error)
  })
  $('cases').innerHTML = options(
    [...list.map((x) => [x.id, (x.archived ? 'Archived · ' : '') + x.name]), ['new', '＋ New case']],
    C.id,
  )
  $('capture').innerHTML = options(
    [...C.captures.map((x) => [x.id, x.machine + ' / ' + x.name]), ['new', '＋ New capture']],
    cap,
  )
}
const inputs = () => C.files.filter((f) => f.cap === cap)
const capture = () => C.captures.find((x) => x.id === cap)
// The worker receives one capture at a time. Only indicator references are case-wide.
