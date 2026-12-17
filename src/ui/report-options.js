'use strict'
function reports() {
  view.innerHTML =
    box(
      'Report sections',
      '<p>Reports use this capture, case information and case-wide indicators. Review exported material for sensitive content. Use Manage case to edit methodology and conclusions.</p><div class="grid">' +
        sections
          .map((s, i) => '<label><input id="s' + i + '" type="checkbox" checked> ' + s + '</label>')
          .join('') +
        '</div>',
    ) +
    box(
      'Include findings',
      '<details><summary>' +
        D.findings.length +
        ' review leads</summary>' +
        D.findings
          .map(
            (f, i) =>
              '<label><input type="checkbox" id="inc' +
              i +
              '" ' +
              (annotation(f.key).status === 'Dismissed' ? '' : 'checked') +
              '> ' +
              esc([f.name, f.artifact, f.plugin, annotation(f.key).status || 'Unreviewed'].join(' · ')) +
              '</label>',
          )
          .join('') +
        '</details>',
    ) +
    '<div class="row">' +
    ['HTML', 'PDF', 'DOCX', 'Markdown', 'CSV', 'JSON'].map((type) => btn(type, 'report' + type)).join('') +
    '</div>'
  for (const t of ['HTML', 'PDF', 'DOCX', 'Markdown', 'CSV', 'JSON'])
    $('report' + t).onclick = () => exportReport(t)
}
