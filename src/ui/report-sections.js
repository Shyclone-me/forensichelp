'use strict'
const sections = [
  'Case',
  'Inventory',
  'System',
  'Processes',
  'Cross-view',
  'Network',
  'Commands',
  'Timeline',
  'Memory',
  'Kernel',
  'Files',
  'Indicators',
  'Findings',
  'Notes',
  'Limitations',
  'Conclusions',
  'Process diagram',
  'Network diagram',
]
function reportData() {
  const data = [],
    diagrams = []
  function section(name, rows) {
    if ($('s' + sections.indexOf(name)).checked) data.push({ name, rows })
  }
  section('Case', [
    {
      case: C.name,
      caseId: C.id,
      capture: capture().name,
      machine: capture().machine,
      workspace: C.fixture ? 'Synthetic fixture' : 'Investigation',
      captureId: cap,
      description: C.description,
      investigator: C.investigator,
      objectives: C.objectives,
      method: C.method || 'Review supplied Volatility outputs and correlate within one capture.',
      manualImageMD5: capture().md5,
      manualImageSHA256: capture().sha256,
    },
  ])
  section(
    'Inventory',
    inputs().map((f) => ({
      reference: f.id,
      file: f.label,
      plugin: f.plugin,
      selection: f.sourceMode,
      os: f.os,
      version: f.version,
      records: f.recordCount,
      warnings: f.warnings.length,
      total: f.counts.total,
      unit: f.rowUnit,
      parsed: f.counts.parsed + f.counts.structure,
      syntax: f.counts.structure,
      partial: f.counts.partial,
      unparsed: f.counts.unparsed,
      md5: f.md5,
      sha256: f.sha256,
      verification: f.verified || 'Not verified',
    })),
  )
  for (const [k, v] of Object.entries(areas))
    section(
      { files: 'Files', commands: 'Commands', process: 'Processes' }[k] || v,
      D.all
        .filter((r) => r.area === k)
        .map((r) => ({
          reference: r.key,
          source: sourceTitle(r),
          record: r.raw,
          quality: r.quality || r.uncertain,
        })),
    )
  section(
    'Cross-view',
    D.processes.map((p) => ({
      pid: p.pid,
      tid: p.tid,
      name: p.name,
      status: p.status,
      sources: [...p.observations, ...p.extras].map((r) => r.key).join(' '),
      review: [...p.warnings, ...p.reasons].join(' · '),
    })),
  )
  section('Timeline', D.events)
  section(
    'Indicators',
    iocRows().map((r) => ({ ...r, scope: 'Case-wide', sources: r.sources.join(' ') })),
  )
  section(
    'Findings',
    D.findings
      .filter((r, i) => $('inc' + i).checked)
      .map(({ name, severity, confidence, why, benign, next, source, key, plugin }) => ({
        name,
        severity,
        confidence,
        why,
        benign,
        next,
        source,
        plugin,
        decision: annotation(key).status || 'Unconfirmed',
        evidence: cache.get(source)?.raw,
        reviewNotes: annotation(key).notes,
      })),
  )
  section('Notes', [
    { investigator: C.investigator, manual: C.manual, checklist: C.checklist },
    ...Object.entries(C.annotations)
      .filter(
        ([k]) =>
          inputs().some((f) => k.startsWith(f.id)) ||
          D.events.some((e) => e.key === k) ||
          k.startsWith('['),
      )
      .map(([reference, a]) => ({ reference, ...a })),
  ])
  section('Limitations', [
    {
      text: 'Analysis of imported outputs only. Incomplete captures, clock uncertainty, aliasing, stale objects and PID reuse can affect conclusions. Rule matches and extracted indicators require corroboration. Candidate indicators span the case.',
    },
  ])
  section('Conclusions', [{ investigator: C.investigator, text: C.conclusions }])
  for (const [i, a] of [
    [16, 'process'],
    [17, 'network'],
  ]) {
    const nodes = nodeSet(D, a)
    if ($('s' + i).checked && nodes.length) diagrams.push({ name: sections[i], svg: diagram(nodes).svg() })
  }
  return { data, diagrams }
}
