'use strict'
function inspect(id) {
  const p = D.processes[id]
  if (!p) return
  const related = [...p.observations, ...p.extras, ...p.related]
  const fields = {
    User: /^(e?uid|user(name)?)$/i,
    Group: /^(e?gid|group)$/i,
    Privileges: /privilege|capabilit/i,
    Path: /^(path|imagefilepath)$/i,
    Arguments: /args|cmd$|commandline|arguments/i,
    Environment: /environment|variable|^key$/i,
    Created: /^created?$|creationtime|createtime|^starttime$/i,
    Exited: /exittime|exitstate/i,
  }
  const values = {}
  for (const [title, pattern] of Object.entries(fields)) {
    values[title] = related
      .flatMap((r) =>
        Object.entries(r.fields)
          .filter(([k]) => pattern.test(norm(k)))
          .map(([k, v]) => k + ' = ' + v + ' · ' + r.plugin + ' #' + r.row),
      )
      .slice(0, 40)
      .join('\n')
  }
  const sections = Object.entries(areas)
    .map(([area, title]) => {
      const rows = related.filter((r) => r.area === area)
      return (
        '<details ' +
        (rows.length && rows.length <= 5 ? 'open' : '') +
        '><summary>' +
        title +
        ' · ' +
        (rows.length || 'Unavailable') +
        '</summary>' +
        rows.slice(0, 150).map(recordHTML).join('') +
        (rows.length > 150 ? 'More records in module' : '') +
        '</details>'
      )
    })
    .join('')
  const findings = D.findings.filter((x) => x.identity === id),
    events = D.events.filter((x) => x.identity === id)
  dialog(
    p.name + ' · PID ' + p.pid,
    '<div class="row">' +
      btn('Locate in tree', 'locate', true) +
      btn('Related events (' + events.length + ')', 'events') +
      '</div>' +
      dl({
        Status: p.status,
        Sources: p.sources.join(', '),
        'Identity references': p.observations
          .map(
            (r) =>
              sourceTitle(r) +
              ' · PID ' +
              r.pid +
              ' / PPID ' +
              (r.ppid ?? '—') +
              ' / TID ' +
              (r.tid ?? '—') +
              ' · ' +
              (r.offset || '—') +
              ' ' +
              (r.offsetType || ''),
          )
          .join('\n'),
        TID: p.tid,
        PPID: p.ppid,
        Parent: D.processes[p.parent]?.name,
        Children: p.children.map((i) => D.processes[i].name + ' (' + D.processes[i].pid + ')').join(', '),
        Review: [...p.reasons, ...p.warnings].join(' · '),
        ...values,
      }) +
      '<div class="row">' +
      [p.parent, ...p.children]
        .filter((i) => i != null)
        .slice(0, 30)
        .map(
          (i) =>
            '<button data-inspect="' +
            i +
            '">' +
            (i === p.parent ? 'Parent' : 'Child') +
            ' · ' +
            esc(D.processes[i].name) +
            ' · ' +
            D.processes[i].pid +
            '</button>',
        )
        .join('') +
      '</div>' +
      sections +
      '<h3>Findings</h3>' +
      findings.map((f) => '<p>' + esc(f.name + ' · ' + f.plugin + ' · ' + f.why) + '</p>').join('') +
      markForm(p.key),
  )
  $('locate').onclick = () => {
    showThreads = p.thread
    focusId = id
    go(1)
  }
  $('events').onclick = () => {
    go(5)
    timeline(p.id)
  }
  markBind(p.key)
}
