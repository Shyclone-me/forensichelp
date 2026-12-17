'use strict'
function compareFiles() {
  if (C.files.length < 2) return notice('Add a second evidence source to compare.')
  const sources = C.files.map((f) => {
    const c = C.captures.find((x) => x.id === f.cap)
    return [f.id, [c.machine, c.name, f.label, f.plugin, f.id.slice(0, 6)].join(' · ')]
  })
  dialog(
    'Compare evidence',
    '<p>Manual comparison only. Exact normalized rows are compared as multisets. No process links are created across captures.</p>' +
      select('First source', 'compareA', sources) +
      select('Second source', 'compareB', sources, sources[1][0]) +
      btn('Compare rows', 'diff', true) +
      '<div id="diffRows"></div>',
  )
  $('diff').onclick = async () => {
    const a = C.files.find((f) => f.id === value('compareA')),
      b = C.files.find((f) => f.id === value('compareB'))
    if (a === b) return notice('Choose two different sources.')
    const target = $('diffRows')
    const left = await artifact(a),
      right = await artifact(b)
    const delta = await job('diff', [left.records, right.records])
    target.innerHTML =
      '<p>' +
      esc(a.sha256 === b.sha256 ? 'Original bytes share SHA-256' : 'Original SHA-256 hashes differ') +
      '</p>' +
      stats({ Common: delta.common, 'First only': delta.left, 'Second only': delta.right }) +
      '<p>First 100 differences</p><pre>' +
      esc(delta.preview.join('\n')) +
      '</pre>'
    await persist('Compared sources', a.id + ' / ' + b.id)
  }
}
