'use strict'
function derive(files, rules, manual = []) {
  const all = files.flatMap((f) =>
    f.records.map((r, i) => ({ ...r, key: f.id + '.' + i, file: f.id, label: f.label })),
  )
  const d = identities(all.filter((r) => r.area === 'process'))
  const ps = d.processes,
    index = groupBy(ps, (p) => p.pid)
  const events = [],
    findings = [],
    indicators = new Map()
  const modules = all.filter((r) => r.area === 'kernel')
  const scanned = new Set(modules.filter((r) => r.plugin === 'modscan').map((r) => r.module.toLowerCase()))
  const listed = new Set(
    modules.filter((r) => ['lsmod', 'modules'].includes(r.plugin)).map((r) => r.module.toLowerCase()),
  )
  const candidates = (type, value, r) => {
    if (!value || value === '*' || value.length > 2048) return
    const k = JSON.stringify([
      type,
      ['Path', 'File', 'Process', 'Module', 'URL'].includes(type) ? value : value.toLowerCase(),
    ])
    if (!indicators.has(k)) indicators.set(k, { type, value, key: k, sources: [] })
    indicators.get(k).sources.push(r.key)
  }
  const enabled = rules
    .filter((x) => x.enabled)
    .map((r) => ({
      ...r,
      tokens: r.terms
        .toLowerCase()
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    }))
  const methods = groupBy(
    all.filter(
      (r) =>
        r.area === 'process' &&
        !r.quality &&
        !viewThread(r) &&
        !['enumeration', 'psxview'].includes(r.plugin),
    ),
    (r) => r.os,
  )
  const coverage = new Map([...methods].map(([os, rr]) => [os, new Set(rr.map((x) => x.plugin)).size]))
  for (const r of all) {
    if (r.pid != null && r.area !== 'process') {
      const pool = index.get(r.pid) || []
      const matches =
        pool.length > 128 || pool.some((p) => p.uncertain)
          ? []
          : pool.filter(
              (p) =>
                !p.uncertain &&
                (p.status !== 'Terminated' || (!!viewTime(p.exited) && !!viewTime(r.created))) &&
                (r.ppid == null || p.ppid == null || r.ppid === p.ppid) &&
                (!r.os || !p.os || r.os === p.os) &&
                (!viewThread(r) ? !p.thread : r.tid === p.tid) &&
                (!r.name ||
                  p.observations.some(
                    (o) =>
                      o.name === r.name ||
                      (r.os === 'Windows' && o.name.toLowerCase() === r.name.toLowerCase()),
                  )) &&
                !(
                  viewOrder(viewTime(r.created), viewTime(p.created)) < 0 ||
                  viewOrder(viewTime(r.created), viewTime(p.exited)) > 0
                ),
            )
      if (matches.length === 1) {
        if (!r.name && !viewTime(r.created) && r.ppid == null) {
          r.uncertain = 'PID only · verify manually'
        } else {
          r.identity = matches[0].id
          matches[0].related.push(r)
        }
      } else if (pool.length) r.uncertain = 'Unresolved PID or conflicting metadata'
    }
    const p = ps[r.identity],
      f = Object.fromEntries(Object.entries(r.fields).map(([k, v]) => [norm(k), String(v ?? '')]))
    if (r.area === 'network') r.scope = r.scopeType || addressType(r.remote || r.local)
    if (r.area === 'kernel') {
      const unmatched =
        ['modscan', 'hidden_modules'].includes(r.plugin) &&
        listed.size &&
        !listed.has(r.module.toLowerCase())
      const listOnly = r.plugin === 'modules' && scanned.size && !scanned.has(r.module.toLowerCase())
      r.visibility = listOnly
        ? 'List only'
        : unmatched
          ? 'Scan only'
          : /^(hidden_modules|check_modules)$/.test(r.plugin) ||
              /hook|unknown/i.test(f.symbol || f.handlersymbol || '') ||
              (f.inscan === 'True' && f.inprocfs === 'False')
            ? 'Review'
            : listed.has(r.module.toLowerCase())
              ? 'Listed'
              : 'Observed'
    }
    const emitted = new Set()
    for (const [field, time] of Object.entries({ ...f, created: r.created, exited: r.exited })) {
      if (
        !/time|^created$|^exited$|^start$|^exit$|^changed$|^modified$|^accessed$/.test(field) &&
        !(r.plugin === 'info' && field === 'value' && /time/i.test(f.variable))
      )
        continue
      const t = viewTime(time)
      if (!t || emitted.has(time)) continue
      emitted.add(time)
      events.push({
        key: r.key + '.' + field,
        source: r.key,
        stamp: time,
        seconds: t.seconds,
        fraction: t.fraction,
        zone: t.zoned ? 'Zoned' : 'Unspecified',
        category: r.area,
        event: field + ' · ' + (r.command || r.path || r.module || r.name || f.variable || r.plugin),
        pid: r.pid,
        identity: r.identity,
        plugin: r.plugin,
        kind: 'Observed',
      })
    }
    if (r.area === 'memory')
      r.anonymous =
        r.fields.PrivateMemory === '1'
          ? 'Private'
          : !r.path
            ? 'Unnamed · verify backing'
            : r.path === '[anon]'
              ? 'Anonymous'
              : 'Named'
    if (r.name) candidates('Process', r.name, r)
    if (r.path) {
      candidates('Path', r.path, r)
      candidates('File', r.path.split(/[\\/]/).pop(), r)
    }
    if (r.module && r.area === 'kernel') candidates('Module', r.module, r)
    for (const [v] of (r.raw || '').matchAll(
      /https?:\/\/[^\s"'<>]+|\b(?:[a-f\d]{64}|[a-f\d]{40}|[a-f\d]{32})\b|\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:[a-f\d]{0,4}:){2,7}[a-f\d]{0,4}|\b(?:[\w-]{1,63}\.){1,12}[a-z]{2,24}\b/gi,
    )) {
      if (/^https?:/i.test(v)) candidates('URL', v, r)
      else if (v.includes(':')) {
        try {
          candidates('IPv6', new URL('http://[' + v + ']/').hostname.slice(1, -1), r)
        } catch {}
      } else if (/^\d+\./.test(v)) {
        if (v.split('.').every((x) => +x < 256)) candidates('IPv4', v, r)
      } else if (v.includes('.')) {
        if (!/\.(exe|dll|so|sys|bin)$/i.test(v)) candidates('Domain', v, r)
      } else candidates({ 32: 'MD5', 40: 'SHA-1', 64: 'SHA-256' }[v.length], v, r)
    }
    const lower = (r.raw || '').toLowerCase()
    for (const rule of enabled) {
      if (rule.contains && !lower.includes(rule.contains.toLowerCase())) continue
      const tokens = rule.tokens,
        first = p?.key === r.key
      let hit = false
      switch (rule.id) {
        case 'r0':
          hit = first && p.unmatched
          break
        case 'r1':
          hit = r.area === 'process' && 'path' in f && !r.path
          break
        case 'r2':
          hit = /[\\/](tmp|temp)[\\/].*\.(exe|dll|sh|elf|sys|bin)$/i.test(r.path)
          break
        case 'r3':
          hit = /write.*execute|execute.*write|[r-]wx/i.test(r.perms)
          break
        case 'r4':
          hit = first && (p.inconsistent || p.uncertain)
          break
        case 'r5':
          hit =
            r.area === 'network' && tokens.some((x) => [r.localPort, r.remotePort, r.remote].includes(x))
          break
        case 'r6':
          hit = ['Review', 'Scan only', 'List only'].includes(r.visibility)
          break
        case 'r7':
          hit = viewOrder(viewTime(r.exited), viewTime(r.created)) < 0
          break
        case 'r8':
          hit = first && (p.missing || tokens.includes((ps[p.parent]?.name + '>' + p.name).toLowerCase()))
          break
        case 'r9':
          hit =
            (f.euid === '0' && /^\d+$/.test(f.uid) && f.uid !== '0') ||
            (/enabled/i.test(f.attributes) && /debug|impersonate/i.test(f.privilege))
          break
        case 'r10':
          hit =
            first &&
            tokens.some(
              (t) =>
                t !== r.name.toLowerCase() &&
                t.replace(/[01]/g, (x) => (x === '0' ? 'o' : 'l')) ===
                  r.name.toLowerCase().replace(/[01]/g, (x) => (x === '0' ? 'o' : 'l')),
            )
          break
        case 'r11':
          hit = r.command && tokens.some((t) => r.command.toLowerCase().includes(t))
          break
        case 'r12':
          hit = r.plugin === 'malfind'
          break
        case 'r13':
          hit = r.path && tokens.some((t) => r.path.toLowerCase().includes(t))
          break
        case 'r14':
          hit =
            (r.area === 'process' ||
              (r.area === 'memory' && /x|execute/i.test(r.perms)) ||
              /\.(exe|elf|dll|so|sh)$/i.test(r.path)) &&
            /(?:^|[\\/])\.[^.\\/]/.test(r.path)
          break
        case 'r15': {
          const leaf = r.path.split(/[\\/]/).pop()
          const normalize = (x) => (r.os === 'Windows' ? x.toLowerCase() : x)
          hit =
            r.area === 'process' &&
            r.name &&
            leaf &&
            normalize(r.name) !== normalize(leaf) &&
            !(r.name.length >= 14 && normalize(leaf).startsWith(normalize(r.name)))
          break
        }
        case 'r16':
          hit =
            r.area === 'network' &&
            /^LISTEN(?:ING)?$/i.test(r.state) &&
            ['::', '0.0.0.0', '*'].includes(r.local) &&
            (r.pid == null || tokens.includes(r.localPort))
          break
        case 'r17':
          hit = r.area === 'memory' && /x|execute/i.test(r.perms) && /\(deleted\)\s*$/i.test(r.path)
          break
        case 'r18':
          hit =
            first &&
            !p.thread &&
            !p.uncertain &&
            ['List-only', 'Tree-only', 'Other'].includes(p.status) &&
            r.plugin !== 'psxview' &&
            coverage.get(r.os) > 1
          break
        case 'r19':
          hit = tokens.some((t) => [r.path, r.command, f.cmd].some((v) => v?.toLowerCase().includes(t)))
          break
        default:
          hit = tokens.some((t) => lower.includes(t))
      }
      if (hit)
        findings.push({
          ...rule,
          key: r.key + '-' + rule.id,
          source: r.key,
          plugin: r.plugin,
          identity: r.identity,
          pid: r.pid,
          artifact: r.path || r.module || r.name || r.command || r.remote,
        })
    }
  }
  events.push(...manual)
  events.sort(
    (a, b) =>
      a.seconds - b.seconds ||
      (a.fraction || '').padEnd(9, '0').localeCompare((b.fraction || '').padEnd(9, '0')),
  )
  return { ...d, all, events, findings, indicators: [...indicators.values()] }
}
