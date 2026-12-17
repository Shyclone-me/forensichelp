'use strict'
function auditLog() {
  const log = [...C.audit].reverse()
  dialog(
    'Analyst activity',
    '<p>Local history for this case. Audit entries describe actions and references, not independent proof of authorship.</p>' +
      btn('Download audit', 'logDownload') +
      '<div id="logRows"></div><div class="row">' +
      btn('Earlier', 'logEarlier') +
      btn('Later', 'logLater') +
      '</div>',
  )
  let pos = 0
  function draw() {
    $('logRows').innerHTML = log
      .slice(pos, pos + 50)
      .map((a) => '<h3>' + esc(a.action) + '</h3>' + dl(a))
      .join('')
    $('logEarlier').disabled = pos + 50 >= log.length
    $('logLater').disabled = !pos
  }
  $('logEarlier').onclick = () => {
    pos += 50
    draw()
  }
  $('logLater').onclick = () => {
    pos -= 50
    draw()
  }
  $('logDownload').onclick = () => save(JSON.stringify(log, null, 2), 'SHY-audit.json', 'application/json')
  draw()
}
