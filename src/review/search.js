'use strict'
function searchArtifacts() {
  view.innerHTML =
    '<div class="row bar">' +
    btn('Inventory', 'inventoryBack') +
    btn('Search entire case', 'caseSearch') +
    '<p>All parsed evidence in the active capture, plus preserved partial and unparsed rows.</p></div><div id="grid"></div>'
  $('inventoryBack').onclick = inventory
  $('caseSearch').onclick = caseSearch
  const unknown = inputs().flatMap((f) =>
    (f.review || []).map((r) => ({
      ...r,
      plugin: f.plugin,
      area: 'Review',
      file: f.id,
      label: f.label,
      key: f.id + '.review.' + r.row,
    })),
  )
  const seen = new Set(unknown.map((r) => r.file + '-' + r.row))
  grid(
    [...D.all.filter((r) => !seen.has(r.file + '-' + r.row)), ...unknown],
    {
      Area: 'area',
      Plugin: 'plugin',
      Source: 'label',
      Row: 'row',
      PID: 'pid',
      Evidence: 'raw',
      Review: 'reason',
      Notes: (r) => annotation(r.key).notes,
    },
    (r) => {
      if (r.area !== 'Review') return showRecord(r.key)
      dialog(
        r.label + ' · row ' + r.row,
        '<p>' + esc(r.reason) + '</p><pre>' + esc(r.raw) + '</pre>' + markForm(r.key),
      )
      markBind(r.key)
    },
    ['Plugin', 'Area'],
    'artifacts',
  )
}
