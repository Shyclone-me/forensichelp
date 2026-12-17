'use strict'
function inventory() {
  view.innerHTML =
    '<div class="row bar">' +
    btn('Backup case', 'backup') +
    btn('Restore backup', 'restore') +
    '<input type="file" id="backupInput" hidden><span class="push"></span>' +
    btn('All artifacts', 'allRows') +
    btn('Compare', 'compareFiles') +
    btn('Audit log', 'audit') +
    btn('Review quality', 'quality') +
    '</div><p>Files and pasted text stay in this browser origin. Click a source to verify its hashes, inspect warnings or correct the detected plugin. Check inferred labels before relying on cross-view results.</p><div id="grid"></div>'
  $('backup').onclick = backup
  $('restore').onclick = () => $('backupInput').click()
  $('backupInput').onchange = async (e) => {
    const f = e.target.files[0]
    if (f)
      try {
        await restore(f)
      } catch (err) {
        notice('Restore failed. ' + err.message)
      } finally {
        e.target.value = ''
      }
  }
  $('allRows').onclick = searchArtifacts
  $('compareFiles').onclick = compareFiles
  $('audit').onclick = auditLog
  $('quality').onclick = () =>
    dialog(
      'Evidence quality',
      inputs()
        .map((f) =>
          box(
            f.label,
            dl({
              Source: f.plugin,
              Records: f.recordCount,
              Parsed: f.counts.parsed + f.counts.structure,
              Partial: f.counts.partial,
              Unparsed: f.counts.unparsed,
              'Extra fields': f.extra.join(', '),
            }) +
              '<pre>' +
              esc(f.warnings.slice(0, 500).join('\n') || 'No warnings') +
              '</pre>',
          ),
        )
        .join(''),
    )
  grid(
    inputs(),
    {
      Evidence: 'label',
      Plugin: 'plugin',
      Selection: 'sourceMode',
      OS: 'os',
      Version: 'version',
      Format: 'kind',
      Records: (f) => f.recordCount,
      Total: (f) => f.counts.total,
      Parsed: (f) => f.counts.parsed + f.counts.structure,
      Partial: (f) => f.counts.partial,
      Unparsed: (f) => f.counts.unparsed,
      Bytes: 'size',
      Warnings: (f) => f.warnings.length,
      'Additional fields': (f) => f.extra.join(', '),
      SHA256: 'sha256',
      MD5: 'md5',
      Verified: 'verified',
    },
    evidence,
    ['Plugin'],
    'inventory',
  )
}
