'use strict'
const sourceTitle = (r) => [r.label, r.plugin, 'row ' + r.row].join(' · ')
const recordHTML = (r) =>
  '<details><summary>' +
  esc(sourceTitle(r)) +
  '</summary>' +
  dl({ Reference: r.key, ...r.fields }) +
  '<pre>' +
  esc(r.raw) +
  '</pre></details>'
function showRecord(key) {
  const r = cache.get(key)
  if (!r) return
  dialog(
    r.plugin + ' · ' + r.label,
    dl({
      'Source row': r.row,
      'Record reference': r.key,
      PID: r.pid,
      TID: r.tid,
      Process: r.name,
      Quality: r.quality || r.partial || r.uncertain || 'No reported issues',
      ...r.fields,
    }) +
      '<pre>' +
      esc(r.raw) +
      '</pre><div class="row">' +
      (r.identity != null
        ? btn('Process inspector', 'jump')
        : r.pid != null
          ? btn('Review PID candidates', 'candidates')
          : '') +
      btn('Source evidence', 'source') +
      '</div>' +
      (r.area === 'files'
        ? field('Manually recorded extracted artifact hash', 'hash', annotation(key).hash)
        : '') +
      markForm(key),
  )
  if ($('jump')) $('jump').onclick = () => inspect(r.identity)
  if ($('candidates'))
    $('candidates').onclick = () => {
      const options = D.processes.filter((p) => p.pid === r.pid)
      dialog(
        'Review candidate identities',
        recordHTML(r) +
          '<p>No link was inferred. Select a candidate to inspect its evidence. Document any conclusion in the original record notes.</p>' +
          options
            .map(
              (p) =>
                '<button data-inspect="' +
                p.id +
                '">' +
                esc([p.name, p.tid, p.created, p.status].join(' · ')) +
                '</button>',
            )
            .join(' ') +
          (options.length ? '' : 'No candidate with this PID.') +
          markForm(key),
      )
      markBind(key)
    }
  $('source').onclick = () => evidence(inputs().find((f) => f.id === r.file))
  markBind(key, () => (r.area === 'files' ? { hash: value('hash') } : {}))
}
