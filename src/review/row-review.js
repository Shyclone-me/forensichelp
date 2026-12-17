'use strict'
function rowReview(f) {
  const records = f.review || []
  dialog(
    'Row review · ' + f.label,
    stats({
      'Data parsed': f.counts.parsed,
      Partial: f.counts.partial,
      Unparsed: f.counts.unparsed,
      'Parsed structure': f.counts.structure,
    }) +
      '<p>Original line or JSON entry numbers are one-based. Review text is decoded for display. Download the original for byte-exact evidence.</p><div class="row"><select id="disposition">' +
      options(['All issues', 'partial', 'unparsed']) +
      '</select><input id="rowSearch" type="search" placeholder="Find a value or row"><span class="push"></span>' +
      btn('Back to source', 'sourceBack') +
      '</div><div id="issuesList"></div><div class="row">' +
      btn('Previous', 'older') +
      btn('Next', 'newer') +
      '</div>',
  )
  let offset = 0
  function draw() {
    const q = value('rowSearch').toLowerCase()
    const matches = records.filter(
      (r) =>
        (value('disposition') === 'All issues' || value('disposition') === r.status) &&
        (!q || [r.row, r.raw, r.reason].join(' ').toLowerCase().includes(q)),
    )
    $('issuesList').innerHTML =
      '<p>' +
      matches.length +
      ' matching rows</p>' +
      matches
        .slice(offset, offset + 30)
        .map(
          (r) =>
            '<details><summary>#' +
            r.row +
            ' · ' +
            r.status +
            ' · ' +
            esc(r.reason) +
            '</summary><pre>' +
            esc(r.raw) +
            '</pre><button data-annotate="' +
            r.row +
            '">Annotate row</button></details>',
        )
        .join('')
    $('older').disabled = offset === 0
    $('newer').disabled = offset + 30 >= matches.length
  }
  $('issuesList').onclick = (e) => {
    const row = +e.target.dataset.annotate
    if (!row) return
    const key = f.id + '.review.' + row
    dialog(
      'Review row ' + row,
      '<pre>' + esc(records.find((r) => r.row === row).raw) + '</pre>' + markForm(key),
    )
    markBind(key)
  }
  $('sourceBack').onclick = () => evidence(f)
  $('older').onclick = () => {
    offset -= 30
    draw()
  }
  $('newer').onclick = () => {
    offset += 30
    draw()
  }
  $('rowSearch').oninput = $('disposition').onchange = () => {
    offset = 0
    draw()
  }
  draw()
}
