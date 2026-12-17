'use strict'
function parseTable(raw, meta = {}) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
  const lines = text.split(/\r\n?|\n/),
    warnings = [],
    records = []
  const invocation = lines.slice(0, 10).find(pluginCommand)
  function named(source) {
    const name = String(source || '')
      .toLowerCase()
      .replace(/\.(?:txt|log|tsv|csv|json)$/, '')
    return catalog
      .filter((c) => {
        const k = c.plugin.toLowerCase()
        return name
          .split(/\s+/)
          .some((t) =>
            [k, 'windows.' + k, 'linux.' + k, 'linux_' + k].some(
              (u) =>
                t === u ||
                t.endsWith('-' + u) ||
                t.endsWith('_' + u) ||
                t.startsWith(u + '.') ||
                t.endsWith('.' + u),
            ),
          )
      })
      .sort((a, b) => b.plugin.length - a.plugin.length)[0]?.plugin
  }
  const declared = named(invocation),
    hint = named(meta.filename)
  const relevant = lines.findIndex(
    (l) =>
      l !== invocation &&
      l.trim() &&
      !/^\s*(Volatility |Progress:|INFO |WARNING |DEBUG |[-=+ ]+$)/i.test(l),
  )
  const first = lines[relevant]?.trim() || ''
  const sep = first.includes('\t') ? '\t' : first.includes(',') ? ',' : first.startsWith('|') ? '|' : ''
  let headers = sep
    ? csvRow(first, sep)?.filter(Boolean) || []
    : first.replace(multi, (m) => m.replaceAll(' ', '')).split(/\s+/)
  let json,
    body = text,
    kind = sep === '\t' ? 'TSV' : sep === ',' ? 'CSV' : 'Text'
  if (/^(?:\{|\[\s*(?:\{|\]|$))/.test(first)) {
    kind = 'JSON'
    body = lines
      .slice(relevant)
      .join('\n')
      .replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, (t) =>
        /^\d{16,}$/.test(t) ? '"' + t + '"' : t,
      )
    try {
      json = JSON.parse(body)
      headers = Array.isArray(json?.columns)
        ? json.columns.map(String)
        : Object.keys((Array.isArray(json) ? json[0] : json) || {})
    } catch {
      warnings.push('Malformed JSON. Review original.')
      headers = []
    }
  }
  const inferred = guess(headers)
  const shared = [
    ['pslist', 'psscan', 'pstree', 'pidhashtable'],
    ['modules', 'modscan'],
    ['netscan', 'netstat'],
    ['cmdscan', 'consoles'],
    ['lsmod', 'hidden_modules', 'check_modules'],
    ['ssdt', 'check_idt'],
    ['filescan', 'hidden_modules'],
    ['connections', 'connscan'],
    ['sockets', 'sockscan'],
  ]
  const compatible =
    hint === inferred ||
    inferred === 'unknown' ||
    shared.some((g) => g.includes(hint) && g.includes(inferred))
  const acceptedHint = compatible ? hint : ''
  if (hint && !compatible) warnings.push('Filename conflicts with header. Check the source assignment.')
  let plugin = meta.plugin || declared || acceptedHint || inferred
  if (!meta.plugin && !declared && !acceptedHint) {
    if (
      /^\s*\.*[ \t]*0x[\da-f]+:/im.test(text) ||
      (headers.map(norm).includes('pid') &&
        ['pslist', 'unknown', 'pstree'].includes(plugin) &&
        (/^\s*\*+\s*(?:\d+|0x)/im.test(text) ||
          (Array.isArray(json) && json.some((r) => r?.__children?.length))))
    )
      plugin = 'pstree'
    else if (/^Process:.*Pid:.*Address:/im.test(text)) plugin = 'malfind'
    else if (/^Command line\s*:/im.test(text)) plugin = 'cmdline'
    else if (/^\w+\s+\S+:\s*\d+\s+\S+:\s*\d+.*\/\d+/m.test(text)) plugin = 'linux_netstat'
    else if (/^[\da-f]{8,}\s+\S+\s+\d+$/i.test(first)) plugin = 'lsmod'
    if (meta.os === 'Linux' && plugin === 'ssdt') plugin = 'check_idt'
    if (meta.os === 'Linux' && plugin === 'filescan') plugin = 'hidden_modules'
  }
  if (
    !meta.plugin &&
    !declared &&
    !acceptedHint &&
    plugin === 'pslist' &&
    headers.map(norm).some((k) => ['dtb', 'imagefilename'].includes(k))
  ) {
    plugin = 'enumeration'
    warnings.push('Process schema shared by PsScan and PsList. Confirm source before comparison.')
  }
  if (declared && hint && declared !== hint)
    warnings.push('Command and filename disagree. Verify plugin assignment.')
  const spec = byPlugin.get(plugin),
    area = plugin === 'enumeration' ? 'process' : spec?.area || 'unknown'
  const ks = headers.map(norm)
  let os =
    meta.os ||
    { W: 'Windows', L: 'Linux' }[spec?.platform[0]] ||
    (ks.some((k) => ['comm', 'uid', 'tid', 'dtb'].includes(k))
      ? 'Linux'
      : ks.some((k) => ['imagefilename', 'thds', 'pdb', 'startvpn'].includes(k))
        ? 'Windows'
        : '')
  let version =
    meta.version ||
    spec?.platform[1] ||
    text.match(/Volatility (3)|Volatility Foundation/)?.[1] ||
    (/Volatility Foundation/.test(text)
      ? '2'
      : ks.some((k) => ['imagefilename', 'comm', 'startvpn', 'fileoutput'].includes(k))
        ? '3'
        : '')
  if (!spec && plugin !== 'enumeration') headers = []
  if (headers.length > 256)
    return {
      records,
      os,
      version,
      area,
      kind,
      plugin,
      extra: [],
      skipped: 1,
      warnings: ['Too many columns. Original retained.'],
    }
  if (new Set(ks).size < ks.length && ks.length)
    warnings.push('Repeated column labels. Verify original before interpreting.')
  if (
    ks.includes('tid') &&
    ks.includes('comm') &&
    ks.includes('offset') &&
    !meta.plugin &&
    !declared &&
    !acceptedHint &&
    plugin === 'pstree'
  )
    warnings.push('Possible PID hash table. Confirm source plugin.')
  const extra = headers.filter((k) => !keys.includes(norm(k)) && norm(k) !== 'children')
  function add(row, fields, source, over = {}) {
    const f = Object.create(null)
    for (const [k, v] of Object.entries(fields))
      if (v != null && typeof v !== 'object') f[norm(k)] = String(v).trim()
    const get = (...a) => a.map((k) => f[k]).find((v) => v && !/^(?:-|N\/A|None|null)$/i.test(v)) || ''
    const num = (k) => (/^\d+$/.test(get(k)) && Number.isSafeInteger(+get(k)) ? +get(k) : null)
    if (get('pid') && num('pid') == null)
      warnings.push('Row ' + row + ' invalid PID, preserved without link')
    let name = get('process', 'processname', 'comm', 'imagefilename', 'owner')
    if (!name && !['files', 'kernel', 'memory'].includes(area)) name = get('name')
    if (['proc_maps', 'elfs', 'lsof'].includes(plugin) && !name) name = get('name')
    let path =
      get('path', 'filepath', 'elfpath', 'file', 'details', 'imagefilepath') ||
      (['filescan', 'handles'].includes(plugin) ? get('name') : '')
    const r = {
      row,
      fields,
      raw: source,
      plugin,
      area,
      os,
      version,
      pid: num('pid'),
      ppid: num('ppid'),
      tid: num('tid'),
      name,
      path,
      created: get('createtime', 'timecreated', 'starttime', 'created'),
      exited: get('exittime', 'exit'),
      exitState: get('exitstate'),
      offset: get('offsetv', 'offsetp', 'offset'),
      offsetType: f.offsetv ? 'V' : f.offsetp ? 'P' : '',
      ...over,
    }
    if (area === 'network') {
      for (const side of ['local', 'remote']) {
        const local = side === 'local'
        let addr = local
          ? get('localaddr', 'sourceaddr', 'localaddress', 'localip', 'address')
          : get('foreignaddr', 'foreignaddress', 'destinationaddr', 'remoteaddress', 'remoteip')
        let port = local
          ? get('localport', 'sourceport', 'port')
          : get('foreignport', 'destinationport', 'remoteport')
        const m = addr.match(/^(.+):(\d+|\*)$/)
        if (
          !port &&
          m &&
          (!m[1].includes(':') ||
            m[1].endsWith(']') ||
            (['connections', 'connscan', 'netscan'].includes(plugin) && !('localport' in f)))
        ) {
          addr = m[1]
          port = m[2]
        }
        r[side] = addr.replace(/^\[|\]$/g, '')
        r[side + 'Port'] = port
      }
      Object.assign(r, { protocol: get('protocol', 'proto'), state: get('state') })
      if (plugin.startsWith('linux.ip.')) {
        Object.assign(r, {
          iface: get('interface', 'ifname', 'interfacename', 'device'),
          mac: get('mac', 'macaddress'),
          namespace: get('netns', 'ns', 'namespace'),
          mtu: get('mtu'),
          queue: get('qlen'),
          qdisc: get('qdisc'),
          flags: get('flags'),
          scopeType: get('scopetype', 'scope'),
          promiscuous: get('promiscuous'),
          prefix: get('prefix', 'prefixlen', 'prefixlength'),
          local: get('ip', 'ipaddress', 'address'),
        })
        const issues = []
        if (!r.iface) issues.push('Missing interface')
        if (r.mac && !/^(?:[\da-f]{2}:){5}[\da-f]{2}$/i.test(r.mac)) issues.push('Check link address')
        if (plugin === 'linux.ip.Addr') {
          const ipv6 = r.local.includes(':')
          let ok = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(r.local) && r.local.split('.').every((v) => +v < 256)
          if (ipv6 && /^[0-9a-f:.]+$/i.test(r.local))
            try {
              new URL('http://[' + r.local + ']/')
              ok = true
            } catch {}
          if (!ok) issues.push('Missing or invalid IP')
          if (!/^\d+$/.test(r.prefix) || +r.prefix > (ipv6 ? 128 : 32)) issues.push('Invalid prefix')
        } else if (!/^\d+$/.test(r.mtu)) issues.push('Invalid MTU')
        if (issues.length) warnings.push('Row ' + row + ' ' + issues.join(', '))
      }
    }
    if (area === 'files' && !r.path && get('name')) r.path = get('name')
    if (area === 'commands')
      r.command =
        get(
          'command',
          'commandline',
          'arguments',
          'args',
          'commandarray',
          'data',
          'environment',
          'privilege',
        ) || [get('key', 'variable'), get('value')].filter(Boolean).join('=')
    if (area === 'memory' || area === 'kernel') {
      r.start = get(
        'start',
        'startvpn',
        'base',
        'moduleaddress',
        'address',
        'handleraddress',
        'offsetv',
        'offset',
      )
      r.end = get('end', 'endvpn')
      r.size = get('size', 'codesize')
      r.perms = get('protection', 'flags')
      r.module = get('module', 'modulename', 'drivername', 'name', 'handlersymbol', 'symbol')
      try {
        if (r.start && r.end && r.start.length < 32 && r.end.length < 32) {
          const d = BigInt(r.end) - BigInt(r.start) + (os === 'Windows' ? 1n : 0n)
          if (d < 0n) throw Error()
          r.size = String(d)
        }
      } catch {
        warnings.push('Row ' + row + ' invalid range')
      }
    }
    if (area === 'files')
      r.type =
        get('type', 'filetype') ||
        path
          .split(/[\\/]/)
          .pop()
          .match(/\.([^.]*)$/)?.[1] ||
        ''
    records.push(r)
  }
  if (
    !meta.plugin &&
    !declared &&
    !acceptedHint &&
    ['lsmod', 'netscan', 'pslist', 'modules', 'cmdscan', 'ssdt', 'filescan', 'pstree'].includes(plugin)
  )
    warnings.push(
      'Provisional plugin. Shared column layouts require confirmation against the command used.',
    )
  if (plugin === 'pstree' || ['pslist', 'psscan', 'pidhashtable', 'enumeration'].includes(plugin)) {
    const tree = plugin === 'pstree'
    const res = tree ? parseEvidence(body) : parseView(body)
    if (plugin === 'enumeration') for (const r of res.records) r.provisional = true
    for (const warning of res.warnings) warnings.push(warning)
    const formatParts = res.format.split(' · ')
    os ||= formatParts[1] || ''
    version ||= formatParts[0].match(/[23]/)?.[0] || ''
    for (const ob of tree ? res.nodes : res.records) {
      const f = ob.fields
      if (tree && f['Time and trailing columns']) {
        const values = parts(f['Time and trailing columns'])
        f.CreateTime = values[0]
        f.ExitTime = values[1]
      }
      if (tree && f.Time && !f.CreateTime) f.CreateTime = f.Time
      const details = tree
        ? { name: ob.name, pid: ob.pid, ppid: ob.ppid, treeParent: ob.parent, treeWarnings: ob.warnings }
        : { ...ob, os }
      add(
        ob.row,
        f,
        ob.raw ||
          (json ? JSON.stringify({ pid: ob.pid, ppid: ob.ppid, name: ob.name, ...f }) : lines[ob.row - 1]),
        details,
      )
    }
  } else if (!spec) warnings.push('Unrecognized output. Original retained for manual review.')
  else if (json) {
    const rows = Array.isArray(json.rows) ? json.rows : Array.isArray(json) ? json : [json]
    const stack = rows.slice().reverse()
    let i = 0
    while (stack.length) {
      const item = stack.pop()
      i++
      if (!item || typeof item !== 'object') {
        warnings.push('Row ' + i + ' skipped')
        continue
      }
      const fields = Array.isArray(item)
        ? Object.fromEntries(headers.map((k, j) => [k, item[j]]))
        : { ...item }
      delete fields.__children
      if (Array.isArray(item.__children))
        for (let j = item.__children.length - 1; j >= 0; j--) stack.push(item.__children[j])
      add(i, fields, JSON.stringify(fields))
    }
  } else if (kind !== 'JSON') {
    let ctx = {}
    const header = ks.some((k) => keys.includes(k))
    for (let i = Math.max(0, relevant); i < lines.length; i++) {
      const line = lines[i],
        s = line.trim(),
        row = i + 1
      if (
        line === invocation ||
        !s ||
        /^(?:[-=+|* ]+$|Volatility |Progress:|INFO |WARNING |DEBUG )/i.test(s) ||
        (s === first && header)
      )
        continue
      let m
      if (plugin === 'cmdline' && (m = s.match(/^(.+?)\s+pid:\s*(\d+)/i))) {
        ctx = { Process: m[1], PID: m[2] }
        continue
      }
      if (plugin === 'cmdline' && (m = s.match(/^Command line\s*:\s*(.*)/i))) {
        add(row, { ...ctx, Args: m[1] }, line)
        continue
      }
      if (
        ['consoles', 'cmdscan'].includes(plugin) &&
        (m = s.match(/^(?:ConsoleProcess|CommandProcess):\s*(.*?)\s+Pid:\s*(\d+)/i))
      ) {
        ctx = { Process: m[1], PID: m[2] }
        continue
      }
      if (['consoles', 'cmdscan'].includes(plugin) && (m = s.match(/^Cmd #\d+.*?:\s*(.*)/i))) {
        add(row, { ...ctx, Command: m[1] }, line)
        continue
      }
      if (plugin === 'malfind' && (m = s.match(/^Process:\s*(.*?)\s+Pid:\s*(\d+)\s+Address:\s*(\S+)/i))) {
        add(
          row,
          {
            Process: m[1],
            PID: m[2],
            Address: m[3],
            Protection: lines
              .slice(i + 1, i + 4)
              .join(' ')
              .match(/Protection:\s*(\S+)/i)?.[1],
          },
          line,
        )
        continue
      }
      if (
        plugin === 'linux_netstat' &&
        (m = s.match(/^(\S+)\s+(.+?):\s*(\d+)\s+(.+?):\s*(\d+)\s+(?:(\S+)\s+)?(\S+)\/(\d+)/))
      ) {
        add(
          row,
          {
            Proto: m[1],
            LocalIP: m[2],
            LocalPort: m[3],
            RemoteIP: m[4],
            RemotePort: m[5],
            State: m[6],
            Process: m[7],
            PID: m[8],
          },
          line,
        )
        continue
      }
      if (plugin === 'lsmod' && (m = s.match(/^([\da-f]{8,})\s+(\S+)\s+(\d+)$/i))) {
        add(row, { Address: '0x' + m[1], Name: m[2], Size: m[3] }, line)
        continue
      }
      if (plugin === 'vadinfo' && (m = s.match(/^Pid:\s*(\d+)/i))) {
        ctx = { PID: m[1] }
        continue
      }
      if (
        plugin === 'vadinfo' &&
        (m = s.match(/^VAD node\s+@\s+(\S+).*?Start\s+(\S+).*?End\s+(\S+).*?Tag\s+(\S+)/i))
      ) {
        add(
          row,
          {
            ...ctx,
            Offset: m[1],
            Start: m[2],
            End: m[3],
            Tag: m[4],
            Protection: lines
              .slice(i + 1, i + 5)
              .join(' ')
              .match(/Protection:\s*(\S+)/i)?.[1],
          },
          line,
        )
        continue
      }
      if (!header) {
        warnings.push('Row ' + row + ' unparsed')
        continue
      }
      let cells = sep
        ? csvRow((sep === '|' ? s.replace(/^\||\|$/g, '') : line).replace(/^\*+\s*/, ''), sep)
        : parts(s)
      if (!cells) {
        warnings.push('Row ' + row + ' malformed quoting')
        continue
      }
      if (!sep && ks.includes('state') && ks.includes('pid') && /^-?\d+$/.test(cells[ks.indexOf('state')]))
        cells.splice(ks.indexOf('state'), 0, '')
      if (!sep && cells.length > headers.length)
        cells.splice(headers.length - 1, Infinity, cells.slice(headers.length - 1).join(' '))
      if (cells.length < Math.min(2, headers.length)) {
        warnings.push('Row ' + row + ' skipped')
        continue
      }
      if (cells.length !== headers.length) warnings.push('Row ' + row + ' unexpected column count')
      add(row, Object.fromEntries(headers.map((k, j) => [k, cells[j] ?? ''])), line)
    }
  }
  for (const r of records.filter((x) => x.area === 'process')) {
    const max = r.os === 'Linux' ? 4194303 : 4294967295
    const problems = []
    if (
      !r.offset &&
      Object.entries(r.fields).some(
        ([k, v]) =>
          ['offsetv', 'offsetp', 'offset'].includes(norm(k)) && v && !/^(?:-|N\/A|None)$/i.test(v),
      )
    )
      problems.push('Unreadable structure offset')
    if (r.pid == null || r.pid > max || r.tid > max || r.ppid > max) problems.push('Implausible identifier')
    if (ks.includes('ppid') && r.ppid == null && r.raw && /\s-\d+\s/.test(r.raw))
      problems.push('Invalid PPID')
    if (ks.includes('tid') && r.tid == null) problems.push('Missing or invalid TID')
    if (!r.name || /[\x00-\x1f]/.test(r.name)) problems.push('Missing or damaged name')
    if (r.offset && !/^(0x[\da-f]{1,16}|\d{1,20})$/i.test(r.offset)) {
      problems.push('Malformed offset')
      r.offset = ''
    }
    if ((r.created && !viewTime(r.created)) || (r.exited && !viewTime(r.exited)))
      problems.push('Unrecognized timestamp')
    if (viewOrder(viewTime(r.exited), viewTime(r.created)) < 0) problems.push('Exit precedes creation')
    if (r.exitState && !/^(TASK_RUNNING|EXIT_DEAD|EXIT_ZOMBIE|EXIT_TRACE)$/.test(r.exitState))
      problems.push('Unknown exit state')
    if (r.offset && BigInt(r.offset) > 0xffffffffffffffffn) {
      problems.push('Offset exceeds 64 bits')
      r.offset = ''
    }
    if (plugin === 'psscan' && r.os === 'Linux' && r.pid === 0)
      problems.push('Idle task or stale structure')
    if (plugin === 'psscan' && r.os === 'Windows' && r.pid % 4 !== 0)
      warnings.push('Row ' + r.row + ' atypical Windows PID alignment. Verify structure.')
    if (r.offset && /^0x0+$/i.test(r.offset)) problems.push('Null structure address')
    r.quality = problems.join(' · ')
    if (problems.length)
      warnings.push('Row ' + r.row + ' ' + r.quality + ' · possible stale or damaged structure')
  }
  return {
    sourceMode: meta.plugin ? 'Manual' : declared ? 'Command' : acceptedHint ? 'Filename' : 'Inferred',
    os,
    version,
    plugin,
    area,
    kind,
    extra,
    warnings,
    records,
    skipped: warnings.filter((x) => /skipped|unparsed|malformed/i.test(x)).length,
  }
}

// Every physical text line or logical JSON entry receives a disposition.
// Recognized syntax lines are counted separately from evidence records.
