'use strict'
function ingest(raw, meta = {}) {
  const clean = raw.replace(/^\uFEFF/, '').replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
  const lines = clean.split(/\r\n?|\n/)
  if (lines.at(-1) === '') lines.pop()
  let result
  try {
    result = parseTable(raw, meta)
  } catch (err) {
    result = {
      records: [],
      warnings: ['Parser error. ' + err.message],
      extra: [],
      area: 'unknown',
      plugin: 'unknown',
      kind: 'Text',
    }
  }
  const reasons = new Map()
  for (const w of result.warnings) {
    const match = /^Row (\d+) (?:· )?(.+)/.exec(w)
    if (match) reasons.set(+match[1], match[2])
  }
  const map = new Map(result.records.map((r) => [r.row, r]))
  let rows = lines,
    structured = false
  if (result.kind === 'JSON') {
    try {
      const j = JSON.parse(
        clean
          .slice(clean.search(/^\s*[\[{]/m))
          .replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g, (t) =>
            /^\d{16,}$/.test(t) ? '"' + t + '"' : t,
          ),
      )
      const stack = (Array.isArray(j?.rows) ? j.rows : Array.isArray(j) ? j : [j]).slice().reverse()
      rows = []
      structured = true
      while (stack.length) {
        const obj = stack.pop(),
          kids = obj?.__children ?? obj?.children
        if (Array.isArray(kids)) for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i])
        if (obj && typeof obj === 'object') {
          delete obj.__children
          delete obj.children
        }
        rows.push(JSON.stringify(obj))
      }
    } catch {
      structured = false
    }
  }
  const counts = { parsed: 0, partial: 0, unparsed: 0, structure: 0, total: rows.length }
  const review = []
  let header = '',
    headCells = []
  for (let i = 0; i < rows.length; i++) {
    const row = i + 1,
      source = rows[i] || '',
      s = source.trim(),
      r = map.get(row)
    if (!structured && !r) {
      if (
        !s ||
        /^(?:[-=+|* ]+$|Volatility (?:3|Foundation|Framework)|Progress:|INFO +volatility|DEBUG +volatility|WARNING +volatility)/i.test(
          s,
        ) ||
        pluginCommand(s)
      ) {
        counts.structure++
        continue
      }
      const fields = s
        .replace(multi, (m) => m.replaceAll(' ', ''))
        .split(/[\t ,|]+/)
        .map(norm)
        .filter(Boolean)
      if (
        result.plugin !== 'unknown' &&
        (header === s ||
          (!header &&
            fields.length >= 2 &&
            fields.filter((k) => keys.includes(k)).length >= 2 &&
            fields.some((k) =>
              [
                'pid',
                'interface',
                'ifname',
                'offset',
                'netns',
                'ns',
                'module',
                'index',
                'name',
                'address',
                'variable',
                'superblockaddr',
                'timens',
                'tableaddress',
                'moduleaddress',
                'offsetp',
                'offsetv',
                'sockoffset',
                'tablename',
                'time',
              ].includes(k),
            )))
      ) {
        header = s
        headCells = fields
        counts.structure++
        continue
      }
    }
    let reason = reasons.get(row) || r?.quality || ''
    if (r) {
      if (
        !structured &&
        header &&
        result.kind === 'TSV' &&
        source.replace(/^\*+\s*/, '').split('\t').length !== header.split('\t').length
      )
        reason ||= 'Column count differs from header'
      if (result.area === 'process' && r.ppid == null && headCells.includes('ppid'))
        reason ||= 'PPID unavailable'
      if (result.area === 'network' && !r.iface && !r.local && !r.remote) reason ||= 'Endpoint missing'
      if (result.area === 'commands' && !r.command) reason ||= 'No command or value'
      if (result.area === 'memory' && !r.start) reason ||= 'Start address missing'
      if (result.area === 'files' && !r.path) reason ||= 'Path unavailable'
      if (source.includes('\uFFFD')) reason ||= 'Possible decoding error'
      if (!reason) {
        counts.parsed++
        continue
      }
      r.partial = reason
    }
    const recoverable =
      r || (!structured && header && /[\t ,|]/.test(s) && s.split(/[\t ,|]+/).filter(Boolean).length >= 2)
    const status = recoverable ? 'partial' : 'unparsed'
    counts[status]++
    review.push({
      row,
      status,
      reason: reason || (recoverable ? 'Partial row. Confirm fields manually.' : 'No matching record'),
      raw: source,
    })
  }
  result.review = review
  result.counts = counts
  result.skipped = counts.unparsed
  result.rowUnit = structured ? 'JSON entries' : 'physical lines'
  return result
}
