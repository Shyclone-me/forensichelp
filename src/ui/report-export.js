'use strict'
async function exportReport(type) {
  const printWindow = type === 'PDF' ? window.open('', '_blank') : null
  try {
    const caseWide = $('s' + sections.indexOf('Indicators')).checked
    if (caseWide && !(await ensureIndicators())) throw Error('Capture changed during report preparation')
    await verifiedExport(caseWide ? C.files : inputs(), 'Report export · ' + type)
    if (page !== 13 || caseWide !== $('s' + sections.indexOf('Indicators')).checked)
      throw Error('Report selection changed. Export cancelled.')
  } catch (err) {
    printWindow?.close()
    return notice(err.message)
  }
  const { data, diagrams } = reportData()
  if (type === 'DOCX') {
    const bytes = await job('docx', { data, diagrams: await Promise.all(diagrams.map(reportImage)) })
    return save(
      bytes,
      'SHY-report.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    )
  }
  if (type === 'JSON')
    return save(JSON.stringify({ data, diagrams }, null, 2), 'SHY-report.json', 'application/json')
  const rows =
    type === 'CSV' &&
    data.flatMap((s) =>
      s.rows.flatMap((r, i) => Object.entries(r).map(([k, v]) => [s.name, i + 1, k, String(v ?? '')])),
    )
  if (type === 'CSV')
    return save(
      csv([
        ['Section', 'Item', 'Field', 'Value'],
        ...rows,
        ...diagrams.map((d) => [d.name, 1, 'svg', d.svg]),
      ]),
      'SHY-report.csv',
      'text/csv',
    )
  if (type === 'Markdown')
    return save(
      '# SHY investigation report\n\n' +
        data
          .map(
            (s) =>
              '## ' +
              s.name +
              '\n\n' +
              s.rows
                .map((r) =>
                  Object.entries(r)
                    .map(([k, v]) => k + ' = ' + String(v ?? ''))
                    .join('\n'),
                )
                .join('\n\n')
                .split(/\r\n?|\n/)
                .map((x) => '    ' + x)
                .join('\n'),
          )
          .join('\n\n') +
        diagrams.map((d) => '\n\n## ' + d.name + '\n\n' + d.svg).join(''),
      'SHY-report.md',
      'text/markdown',
    )
  const html =
    `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'"><title>SHY investigation report</title><style>body{max-width:960px;margin:3em auto;font:14px system-ui;color:#202541}h2{color:#5938aa;border-bottom:1px solid #bbb;padding-bottom:8px}dl{display:grid;grid-template-columns:24% 1fr;border-bottom:1px solid #ddd;overflow-wrap:anywhere;break-inside:avoid}dt{font-weight:bold}dd{white-space:pre-wrap;margin:0 0 6px}svg{max-width:100%;height:auto}</style><h1>SHY investigation report</h1><p>Generated ${new Date().toISOString()} · Reviewed outputs · ${C.fixture ? 'Synthetic fixture' : 'Investigation'}</p>` +
    data.map((s) => '<h2>' + s.name + '</h2>' + s.rows.map(dl).join('')).join('') +
    diagrams.map((d) => '<h2>' + d.name + '</h2>' + d.svg).join('')
  if (type === 'HTML') return save(html, 'SHY-report.html', 'text/html')
  const w = printWindow
  if (!w) return notice('Permit the local print window.')
  w.document.write(html)
  w.document.close()
  w.print()
}
