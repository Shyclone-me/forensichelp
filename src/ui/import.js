'use strict'
const metadata = (f = {}) =>
  '<div class="grid">' +
  select('Operating system', 'os', [['', 'Automatic'], 'Windows', 'Linux'], f.os) +
  select('Volatility version', 'version', [['', 'Automatic'], '2', '3'], f.version) +
  select(
    'Source plugin',
    'plugin',
    [['', 'Automatic'], ...catalog.map((c) => c.plugin), ['unknown', 'Manual review']],
    f.plugin,
  ) +
  '</div>'
const metaValues = () => ({ os: value('os'), version: value('version'), plugin: value('plugin') })
function importer() {
  dialog(
    'Import evidence',
    dl({
      Case: C.name,
      Machine: capture().machine,
      Capture: capture().name,
      Workspace: C.fixture ? 'Synthetic fixture case' : 'Investigation',
    }) +
      metadata() +
      field('Evidence label for pasted output', 'label') +
      field('Paste one plugin output with headers', 'paste', '', 'area') +
      field('Or select multiple output files', 'files', '', 'file') +
      '<p>Manual selections apply to every selected file. Use Automatic for mixed inputs. Confirm shared schemas using the original command.</p>' +
      btn('Import into capture', 'add', true),
  )
  $('files').multiple = true
  $('add').onclick = async () => {
    const selected = [...$('files').files],
      paste = $('paste').value,
      meta = metaValues(),
      target = C,
      current = cap
    if (!selected.length && !paste.trim()) return notice('Paste output or select files.')
    $('add').disabled = true
    try {
      const list = []
      if (paste.trim())
        list.push({ label: value('label') || 'Pasted output', bytes: new TextEncoder().encode(paste) })
      for (const file of selected) list.push({ label: file.name, blob: file })
      for (const f of list) {
        const source = { ...meta, filename: f.label }
        Object.assign(f, await stageSource({ ...f, id: uuid(), cap: current }, source))
      }
      if (C !== target || cap !== current) return notice('Capture changed. Import cancelled.')
      for (const f of list) {
        const prior = C.files.find((x) => x.sha256 === f.sha256)
        if (prior) await verifyFile(prior)
      }
      if (C !== target || cap !== current) return notice('Capture changed. Import cancelled.')
      C.files.push(...list)
      await persist('Imported and verified evidence', list.map((f) => f.id).join(', '))
      await refresh(12)
      notice('Imported ' + list.length + ' sources. Check warnings and inferred plugin names.')
    } finally {
      if ($('add')) $('add').disabled = false
    }
  }
}
$('import').onclick = importer
