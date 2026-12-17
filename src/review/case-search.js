'use strict'
async function caseSearch() {
  const c = C,
    scope = cap,
    term = value('query').trim().toLowerCase()
  if (!term) return notice('Enter a search term first.')
  const button = $('caseSearch')
  button.disabled = true
  const rows = []
  try {
    for (const f of c.files) {
      button.textContent = 'Searching ' + f.label
      const group = c.captures.find((x) => x.id === f.cap)
      const { records, review } = await artifact(f, c)
      if (c !== C || scope !== cap || !button.isConnected) return
      const context = {
        machineName: group.machine,
        captureName: group.name,
        scopeId: f.cap,
        label: f.label,
        plugin: f.plugin,
      }
      const all = [group.machine, group.name, f.label, f.plugin].join(' ').toLowerCase().includes(term)
      const visit = (r, key, reviewOnly) => {
        const a = annotation(key)
        if (all || [r.raw, r.pid, r.name, r.reason, a.notes, a.tags].join(' ').toLowerCase().includes(term))
          rows.push({ ...context, key, row: r.row, raw: r.raw, reason: r.reason, reviewOnly })
      }
      const indexed = new Set()
      records.forEach((r, i) => {
        indexed.add(r.row)
        visit(r, f.id + '.' + i, false)
      })
      for (const r of review)
        if (!indexed.has(r.row) || annotation(f.id + '.review.' + r.row).notes)
          visit(r, f.id + '.review.' + r.row, true)
    }
    button.parentElement.querySelector('p').textContent =
      'Case matches for “' + term + '”. Opening a row selects its capture.'
    button.textContent = 'Active capture'
    button.onclick = searchArtifacts
    grid(
      rows,
      {
        Machine: 'machineName',
        Capture: 'captureName',
        Plugin: 'plugin',
        Source: 'label',
        Row: 'row',
        Evidence: 'raw',
        Notes: (r) => annotation(r.key).notes,
      },
      async (r) => {
        if (cap !== r.scopeId) {
          cap = r.scopeId
          focusId = null
          await refresh(12)
        }
        if (c !== C || cap !== r.scopeId) return
        if (!r.reviewOnly) return showRecord(r.key)
        dialog(
          r.label + ' · row ' + r.row,
          '<p>' + esc(r.reason) + '</p><pre>' + esc(r.raw) + '</pre>' + markForm(r.key),
        )
        markBind(r.key)
      },
      ['Machine', 'Capture', 'Plugin'],
      'case-search',
    )
  } finally {
    button.disabled = false
  }
}
