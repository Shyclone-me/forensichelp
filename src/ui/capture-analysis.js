'use strict'
async function refresh(target = page) {
  const t = ++token
  if (modal.open) modal.close()
  D = null
  $('manage').disabled = $('import').disabled = true
  page = -1
  cache.clear()
  view.textContent = 'Loading capture…'
  await hydrate(C, cap)
  if (t !== token) return
  const sources = inputs().map((f) => ({ records: f.records, id: f.id, label: f.label }))
  const pendingResult = job('derive', [sources, C.rules, C.events.filter((x) => x.cap === cap)])
  // postMessage snapshots the input. Only retain the derived graph in the UI.
  sources.length = 0
  for (const f of inputs()) delete f.records

  const result = await pendingResult
  if (t !== token) return
  await menus()
  if (t !== token) return
  D = result
  cache = new Map(D.all.map((x) => [x.key, x]))
  $('manage').disabled = $('import').disabled = false
  go(target)
}
async function load(id) {
  if (C?.id === id) await pendingWrites.get(C)?.catch(() => {})
  const c = await tx('readonly', (s) => s.get(id))
  await migrateCase(c)
  C = c
  cap = C.captures[0].id
  focusId = null
  localStorage.setItem('shy-current', C.id)
  await refresh(0)
}
