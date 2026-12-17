'use strict'
function dashboard() {
  const files = inputs(),
    a = D.all
  view.innerHTML =
    stats({
      ...D.stats,
      'Review leads': D.findings.filter((f) => annotation(f.key).status !== 'Dismissed').length,
    }) +
    (!files.length
      ? '<div class="box hero"><small>LOCAL INVESTIGATION</small><h2>Start with a memory capture</h2><p>Paste a Volatility table or import several outputs from the same image. Create another capture before investigating a different image.</p><div class="row">' +
        btn('Import outputs', 'startHere', true) +
        btn('Try Windows case', 'win') +
        btn('Try Linux case', 'lin') +
        '</div></div>'
      : '') +
    '<div class="grid">' +
    box(
      C.name,
      dl({
        Capture: capture().name,
        Investigator: C.investigator,
        Description: C.description,
        'Source outputs': files.length,
        'Parsed records': a.length,
        'Import warnings': files.reduce((n, f) => n + f.warnings.length, 0),
        Timeline: D.events.length,
        'Candidate indicators': D.indicators.length,
      }) + btn('Review evidence', 'inv'),
    ) +
    box(
      'Evidence coverage',
      Object.entries(areas)
        .map(([k, title]) => {
          const n = a.filter((r) => r.area === k).length
          return (
            '<div class="row">' +
            title +
            '<span class="push"></span>' +
            n +
            '</div><div class="progress"><div style="width:' +
            (n * 100) / Math.max(1, a.length) +
            '%"></div></div>'
          )
        })
        .join(''),
    ) +
    '</div>' +
    box(
      'Investigation leads',
      '<p>Unmatched leaders exclude threads, ambiguous identities, terminated observations and quality exclusions. Scan-only evidence can reflect stale structures or incomplete coverage. Review each lead against the original output.</p><div id="grid"></div>',
    )
  $('inv').onclick = () => go(12)
  if ($('win')) {
    $('win').onclick = () => sample('Windows')
    $('lin').onclick = () => sample('Linux')
    $('startHere').onclick = importer
  }
  findingTable(D.findings.filter((f) => annotation(f.key).status !== 'Dismissed'))
}
