'use strict'
function findingTable(rows) {
  grid(
    rows,
    {
      Severity: 'severity',
      Rule: 'name',
      Confidence: 'confidence',
      PID: 'pid',
      Artifact: 'artifact',
      Plugin: 'plugin',
      Status: (r) => annotation(r.key).status || 'Unreviewed',
    },
    (r) => {
      const rec = cache.get(r.source)
      dialog(
        r.name,
        dl({
          Severity: r.severity,
          Confidence: r.confidence,
          Explanation: r.why,
          'Possible legitimate explanation': r.benign,
          'Follow-up': r.next,
          Artifact: r.artifact,
          Source: sourceTitle(rec),
        }) +
          '<pre>' +
          esc(rec.raw) +
          '</pre>' +
          btn('Inspect evidence', 'goSource') +
          select(
            'Investigator decision',
            'decision',
            ['Unreviewed', 'Investigate', 'Dismissed', 'Confirmed finding'],
            annotation(r.key).status,
          ) +
          markForm(r.key),
      )
      $('goSource').onclick = () => showRecord(r.source)
      markBind(r.key, () => ({ status: value('decision') }))
    },
    ['Severity', 'Status', 'Rule'],
    'findings',
  )
}
