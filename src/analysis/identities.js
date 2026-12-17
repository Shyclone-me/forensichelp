'use strict'
function groupBy(items, key) {
  const map = new Map()
  for (const item of items) {
    const k = key(item)
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(item)
  }
  return map
}
// Partition only on comparable creation evidence. Never pick the first duplicate as a parent.
// Duplicate counts refer to repeated identity fields within one plugin, not identical raw bytes.
function identities(input) {
  const result = [],
    duplicates = [],
    scanCandidates = []
  const valid = input.filter((x) => !x.quality)
  const knownOS = new Set(valid.map((x) => x.os).filter(Boolean))
  const defaultOS = knownOS.size === 1 ? [...knownOS][0] : ''
  function merge(items, uncertain = false) {
    const observations = [],
      extras = []
    for (const group of groupBy(items, (r) => r.plugin).values()) {
      const unique = groupBy(group, (r) =>
        JSON.stringify([r.name, r.ppid, r.offsetType, r.offset, r.created, r.exited, r.exitState]),
      )
      if (unique.size > 1) {
        uncertain = true
        if (group[0].plugin === 'psscan') scanCandidates.push(...group)
      }
      for (const [first, ...more] of unique.values()) {
        observations.push(first)
        extras.push(...more)
      }
    }
    duplicates.push(...extras)
    const sources = [...new Set(observations.map((r) => r.plugin))]
    const reasons = new Set(),
      ref = observations[0]
    let inconsistent = false
    for (let i = 0; i < observations.length && !uncertain; i++)
      for (let j = 0; j < i; j++) {
        const pair = compareViews([observations[j]], [observations[i]])[0]
        for (const reason of pair.reasons)
          if (/differ|preced|Different operating/.test(reason)) {
            reasons.add(reason)
            if (!reason.includes('address spaces')) inconsistent = true
          }
      }
    const end = items.some((x) => viewTime(x.exited) || /^EXIT_(DEAD|TRACE|ZOMBIE)$/.test(x.exitState))
    const thread = viewThread(ref)
    const lookup = (k) => observations.map((x) => x[k]).find((v) => v != null && v !== '')
    const pids = new Set(items.map((r) => r.ppid).filter((x) => x != null))
    const status = uncertain
      ? 'Ambiguous'
      : end
        ? 'Terminated'
        : inconsistent
          ? 'Inconsistent'
          : sources.length > 1 && !sources.includes('enumeration')
            ? 'Multiple'
            : sources.includes('enumeration')
              ? 'Unconfirmed'
              : ref.plugin === 'psscan'
                ? 'Scan-only'
                : ref.plugin === 'pslist'
                  ? 'List-only'
                  : ref.plugin === 'pstree'
                    ? 'Tree-only'
                    : 'Other'
    if (sources.includes('enumeration'))
      reasons.add('Process source unconfirmed. Assign the actual plugin in Evidence Management.')
    if (end) reasons.add('Exit evidence present. Stale structures may persist.')
    if (uncertain) reasons.add('Multiple possible identities. Check original observations.')
    if (extras.length) reasons.add(extras.length + ' duplicate observations retained')
    if (status === 'Scan-only')
      reasons.add('Only observed by scan. Check coverage, stale objects and thread context.')
    const item = {
      id: result.length,
      key: ref.key,
      pid: ref.pid,
      tid: ref.tid,
      ppid: pids.size === 1 ? [...pids][0] : null,
      os: ref.os || defaultOS,
      name: ref.name,
      thread,
      status,
      sources,
      observations,
      extras,
      reasons: [...reasons],
      created: lookup('created'),
      exited: lookup('exited'),
      related: [],
      uncertain,
      inconsistent,
    }
    result.push(item)
    for (const r of items) r.identity = item.id
  }
  for (const group of groupBy(valid, (r) =>
    [r.os || defaultOS, r.pid, viewThread(r) ? r.tid : ''].join('/'),
  ).values()) {
    const times = group.map((r) => viewTime(r.created)).filter(Boolean)
    if (!times.length) {
      merge(group)
      continue
    }
    const precise = times.reduce((a, b) => (a.fraction.length >= b.fraction.length ? a : b))
    const reuse = times.some((t) => viewOrder(t, precise))
    if (!reuse) {
      merge(group)
      continue
    }
    const bins = new Map(),
      unknown = []
    for (const r of group) {
      const t = viewTime(r.created)
      if (!t || t.zoned !== precise.zoned || t.fraction.length !== precise.fraction.length) {
        unknown.push(r)
        continue
      }
      const key = t.seconds + '.' + t.fraction
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(r)
    }
    for (const rows of bins.values()) {
      merge(rows)
      result.at(-1).reasons.push('PID reuse possible. Different creation times.')
    }
    if (unknown.length) merge(unknown, true)
  }
  const tree = comparisonTree(
    result.map((p) => ({
      list: { ...p, ppid: p.uncertain ? null : p.ppid },
      status: p.status,
      reasons: p.reasons,
    })),
  )
  for (const n of tree.nodes) {
    const p = result[n.id],
      parent = result[n.parent]
    if (parent && (parent.uncertain || parent.os !== p.os)) {
      parent.badLink = true
      n.parent = null
      n.warnings.push('Ambiguous or incompatible parent')
    }
    p.parent = n.parent
    p.children = []
    p.warnings = n.warnings
    p.missing = n.warnings.some((w) => /Missing|No compatible/.test(w))
  }
  for (const p of result) if (p.parent !== null) result[p.parent].children.push(p.id)
  const leaders = result.filter((p) => !p.thread && !p.uncertain)
  const baseline = new Set(
    valid
      .filter((r) => !viewThread(r) && ['pslist', 'pstree', 'pidhashtable'].includes(r.plugin))
      .map((r) => r.os || defaultOS),
  )
  const hasScan = valid.some(
    (r) => !viewThread(r) && r.plugin === 'psscan' && baseline.has(r.os || defaultOS),
  )
  for (const p of leaders) p.unmatched = baseline.has(p.os) && p.status === 'Scan-only'
  return {
    processes: result,
    duplicates,
    scanCandidates,
    stats: {
      'Unique processes': leaders.length,
      Threads: result.filter((x) => x.thread && !x.uncertain).length,
      Duplicates: duplicates.length,
      'Scan candidates': scanCandidates.length,
      'Unmatched leaders': baseline && hasScan ? leaders.filter((p) => p.unmatched).length : '—',
      Inconsistent: leaders.filter((p) => p.inconsistent).length,
      Ambiguous: result.filter((p) => p.uncertain).length,
      'Quality warnings': input.length - valid.length,
    },
  }
}
function addressType(ip) {
  if (!ip || ip === '*') return 'Unknown'
  if (/^(?:127\.|::1$)/.test(ip)) return 'Loopback'
  if (/^(?:0\.0\.0\.0|::)$/.test(ip)) return 'Unspecified'
  if (/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|f[cd][\da-f]{2}:)/i.test(ip)) return 'Private'
  if (/^(169\.254\.|fe[89ab][\da-f]:)/i.test(ip)) return 'Link-local'
  return ip.includes(':') ? 'Other IPv6' : ip.includes('.') ? 'Other IPv4' : 'Other'
}
