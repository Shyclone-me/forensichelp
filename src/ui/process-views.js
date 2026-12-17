'use strict'
function processView() {
  view.innerHTML = stats(D.stats)
  if (page === 1) {
    view.innerHTML +=
      '<label><input type="checkbox" id="threads" ' +
      (showThreads ? 'checked' : '') +
      '> Include thread records</label><div id="graph"></div><div id="groups"></div>'
    $('threads').onchange = (e) => {
      showThreads = e.target.checked
      go(1)
    }
    const nodes = nodeSet(D, 'process', showThreads)
    if (!nodes.length)
      $('groups').innerHTML =
        '<p>Import PsTree, PsScan or PsList to reconstruct a tree. Check evidence quality for excluded observations.</p>'
    graphUI($('graph'), nodes, focusId)
    focusId = null
    $('groups').innerHTML += D.processes
      .filter((p) => p.children.length && p.parent === null)
      .slice(0, 100)
      .map(
        (p) =>
          '<details><summary>' +
          esc(p.name) +
          ' · ' +
          p.children.length +
          ' children</summary>' +
          p.children
            .map(
              (i) =>
                '<button data-inspect="' +
                i +
                '">' +
                esc(D.processes[i].name + ' · ' + D.processes[i].pid) +
                '</button>',
            )
            .join(' ') +
          '</details>',
      )
      .join('')
    return
  }
  const cross = page === 2
  if (cross)
    view.innerHTML +=
      '<details class="box"><summary>Paste PsList, PsTree and PsScan side by side</summary><div class="grid">' +
      ['pslist', 'pstree', 'psscan'].map((k) => field(k, 'multi' + k, '', 'area')).join('') +
      '</div><p>Each nonempty box adds a source to the active capture. Use Evidence Management to remove prior imports.</p>' +
      btn('Import and compare', 'multiAdd', true) +
      '</details>'
  view.innerHTML +=
    '<p>Duplicate records repeat the same identity evidence within one plugin. Scan candidates count all rows in unresolved multi-candidate scan groups. Threads and ambiguous groups are separate. Unmatched leaders require both a scan and a baseline. A difference alone does not establish concealment. Review inferred source names in Evidence Management.</p><div class="row bar">' +
    select('Record group', 'mode', [
      'Leaders',
      'Threads',
      'All identities',
      'Missing parent',
      'Duplicate records',
      'Scan candidates',
      'Quality exclusions',
      'All observations',
    ]) +
    '</div><div id="grid"></div>'
  if (cross)
    $('multiAdd').onclick = async () => {
      const c = C,
        captureId = cap,
        list = []
      for (const plugin of ['pslist', 'pstree', 'psscan']) {
        const text = $('multi' + plugin).value
        if (text.trim())
          list.push({
            id: uuid(),
            cap: captureId,
            label: plugin + ' paste',
            meta: { plugin },
            bytes: new TextEncoder().encode(text),
          })
      }
      if (!list.length) return notice('Paste at least one process output.')
      $('multiAdd').disabled = true
      try {
        for (const f of list) Object.assign(f, await stageSource(f, f.meta))
        if (C !== c || cap !== captureId) return notice('Capture changed. Import cancelled.')
        for (const f of list) {
          const prior = C.files.find((x) => x.sha256 === f.sha256)
          if (prior) await verifyFile(prior)
        }
        if (C !== c || cap !== captureId) return notice('Capture changed. Import cancelled.')
        C.files.push(...list)
        await persist('Added verified cross-view observations', list.map((f) => f.id).join(', '))
        await refresh(2)
        notice(
          list
            .map((f) => f.plugin + ' · ' + f.recordCount + ' rows, ' + f.warnings.length + ' warnings')
            .join(' / '),
        )
      } finally {
        if ($('multiAdd')) $('multiAdd').disabled = false
      }
    }
  const summary = (p, k) =>
    p.observations
      .filter((r) => r.plugin === k)
      .map((r) =>
        [
          r.name,
          'PPID ' + (r.ppid ?? '—'),
          r.offset ? r.offset + ' (' + (r.offsetType || '?') + ')' : '',
          r.created,
          r.exited,
        ]
          .filter(Boolean)
          .join(' · '),
      )
      .join(' | ')
  function draw() {
    const mode = value('mode')
    if (['Duplicate records', 'Scan candidates', 'Quality exclusions', 'All observations'].includes(mode)) {
      const rows =
        mode === 'Duplicate records'
          ? D.duplicates
          : mode === 'Scan candidates'
            ? D.scanCandidates
            : D.all.filter((r) => r.area === 'process' && (mode === 'All observations' || r.quality))
      grid(
        rows,
        {
          Source: 'plugin',
          File: 'label',
          Row: 'row',
          PID: 'pid',
          TID: 'tid',
          Name: 'name',
          Offset: 'offset',
          Space: 'offsetType',
          Warning: 'quality',
        },
        (r) => showRecord(r.key),
        ['Source'],
        'observations',
      )
      return
    }
    const rows = D.processes.filter(
      (p) =>
        mode === 'All identities' ||
        (mode === 'Threads' ? p.thread : mode === 'Missing parent' ? p.missing : !p.thread),
    )
    const cols = cross
      ? {
          Status: 'status',
          PID: 'pid',
          TID: 'tid',
          Process: 'name',
          PPID: 'ppid',
          PsList: (p) => summary(p, 'pslist'),
          PsTree: (p) => summary(p, 'pstree'),
          PsScan: (p) => summary(p, 'psscan'),
          Other: (p) => p.sources.filter((s) => !['pslist', 'psscan', 'pstree'].includes(s)).join(', '),
          References: (p) => [...p.observations, ...p.extras].map((r) => r.key).join(' '),
          Review: (p) => [...p.reasons, ...p.warnings].join(' · '),
          Duplicates: (p) => p.extras.length,
        }
      : processColumns
    grid(rows, cols, (p) => inspect(p.id), ['Status'], 'processes')
  }
  $('mode').onchange = draw
  draw()
}
