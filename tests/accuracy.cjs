const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  vm = require('node:vm'),
  path = require('node:path')
const { ingest, derive, presets, clockLabel } = require('./runtime.cjs')
function check(f) {
  const c = f.counts
  assert.equal(c.parsed + c.structure + c.partial + c.unparsed, c.total)
  assert.equal(c.partial + c.unparsed, f.review.length)
  assert.equal(new Set(f.review.map((r) => r.row)).size, f.review.length)
}
if (process.argv.length > 2) {
  let totals = { files: 0, lines: 0, structure: 0, parsed: 0, partial: 0, unparsed: 0 }
  for (const dir of process.argv.slice(2)) {
    for (const label of fs
      .readdirSync(dir)
      .filter((x) =>
        /^(?:pslist|pstree|psscan|cmdline|netscan|filescan|linux\.ip\.(?:Addr|Link))\.txt$/i.test(x),
      )) {
      const text = fs.readFileSync(path.join(dir, label), 'utf8')
      if (!text) continue
      const f = ingest(text, { filename: label })
      check(f)
      assert.equal(f.counts.total, text.split(/\r\n?|\n/).length - Number(/[\n\r]$/.test(text)))
      const lines = text.split(/\r\n?|\n/)
      for (const r of f.records) {
        const parts = lines[r.row - 1].replace(/^\*+\s*/, '').split('\t')
        if (['pslist', 'pstree', 'psscan'].includes(f.plugin) && /^\d+$/.test(parts[0])) {
          assert.equal(r.pid, +parts[0])
          assert.equal(r.name, parts[2])
          assert.equal(r.offset, parts[3])
        }
      }
      totals.files++
      totals.lines += f.counts.total
      for (const k of ['structure', 'parsed', 'partial', 'unparsed']) totals[k] += f.counts[k]
      console.log(f.plugin, JSON.stringify(f.counts))
    }
  }
  console.log('Local outputs, aggregate only', totals)
  process.exit()
}
const addr = 'NetNS\tIndex\tInterface\tMAC\tPromiscuous\tIP\tPrefix\tScope Type\tState'
const link = 'NS\tInterface\tMAC\tState\tMTU\tQdisc\tQlen\tFlags'
const a = '33\t5\tbridge0\t02:44:55:66:77:88\tFalse\t2001:db8::2\t64\tglobal\tUP'
const l = '33\tbridge0\t02:44:55:66:77:88\tUP\t1500\tfq\t500\tUP,BROADCAST'
for (const [head, line, plugin] of [
  [addr, a, 'linux.ip.Addr'],
  [link, l, 'linux.ip.Link'],
]) {
  for (const separator of ['\t', ',', '  ']) {
    const text =
      '\x1b[34mVolatility 3 Framework 2.28.2\x1b[0m\nProgress: 100\n' +
      [head, line, head, line].join('\n').replaceAll('\t', separator)
    const r = ingest(separator === ',' ? text.replaceAll('UP,BROADCAST', '"UP,BROADCAST"') : text, {
      filename: 'psscan.txt',
    })
    check(r)
    assert.equal(r.plugin, plugin)
    assert.equal(r.records.length, 2)
    assert.equal(r.records[0].iface, 'bridge0')
    assert.equal(r.records[0].namespace, '33')
    assert.equal(r.counts.structure, 4)
    assert.equal(r.counts.parsed, 2)
  }
  const obj = Object.fromEntries(head.split('\t').map((key, i) => [key, line.split('\t')[i]]))
  const r = ingest(JSON.stringify([obj, null, {}]))
  check(r)
  assert.equal(r.plugin, plugin)
  assert.equal(r.counts.total, 3)
  assert.equal(r.counts.partial, 1)
  assert.equal(r.counts.unparsed, 1)
}
const broken = ingest(
  [
    addr,
    a.replace('2001:db8::2', 'badip'),
    a.replace('64', '220'),
    a.split('\t').slice(0, 5).join('\t'),
    'unusable',
    a,
  ].join('\n'),
)
check(broken)
assert.deepEqual(broken.counts, { parsed: 1, partial: 3, unparsed: 1, structure: 1, total: 6 })
const windows = ingest(
  'PID PPID ImageFileName Offset(V) Threads Handles SessionId Wow64 CreateTime ExitTime\n4 0 sys 0x4123 5 30 0 False 2020-02-20 01:01:01 UTC N/A',
  { plugin: 'pstree' },
)
assert.equal(windows.records[0].created, '2020-02-20 01:01:01 UTC')
for (const text of [
  'abc\nbroken\n\n',
  '[{"PID":',
  'Name\tPID\tPPID\nabc\tbad\t0\nthing\t40',
  'unknown\nplain\ninvalid',
])
  check(ingest(text))
const files = []
function add(plugin, ...lines) {
  const f = ingest(lines.join('\n'), { plugin, os: 'Linux' })
  check(f)
  files.push({ ...f, id: 'file' + files.length })
}
add(
  'pslist',
  'PID,PPID,COMM,Path,CreateTime',
  '1,0,init,/sbin/init,2025-01-01 12:00:00 UTC',
  '41,1,app,/opt/.cache/run,2025-01-01 12:01:00.002300 UTC',
)
add('pstree', 'PID,PPID,COMM', '1,0,init')
add('sockstat', 'PID,Process Name,Source Addr,Source Port,State', '41,app,::,4444,LISTEN')
add('proc.Maps', 'PID,Process,Start,End,Flags,File Path', '41,app,0x100,0x200,rwx,/tmp/x (deleted)')
add('lsof', 'PID,Process,FD,Path', '41,app,3,/etc/cron.d/update', '41,,4,/unknown')
add('psaux', 'PID,PPID,COMM,ARGS', '41,1,app,app test')
const d = derive(files, presets),
  ids = d.findings.map((x) => x.id)
for (const id of ['r3', 'r14', 'r15', 'r16', 'r17', 'r18', 'r19']) assert.ok(ids.includes(id), id)
for (const f of d.findings) assert.ok(f.why && f.benign && f.severity && f.confidence && f.source)
assert.equal(d.processes[1].related.length, 4)
assert.equal(d.all.find((r) => r.path === '/unknown').identity, undefined)
assert.equal(clockLabel(d.events.at(-1), 'UTC'), '2025-01-01 12:01:00.002300 UTC')
assert.match(clockLabel(d.events.at(-1), 'Local'), /002300 UTC[+-]/)
assert.equal(
  clockLabel({ stamp: '2025-04-01 00:00:00', zone: 'Unspecified' }, 'Local'),
  '2025-04-01 00:00:00',
)
console.log(
  'PASS IP headers, missing and malformed rows, typed times, PID-only uncertainty, process profile and explainable leads',
)
for (const [header, data, plugin] of [
  [addr, a, 'linux.ip.Addr'],
  [link, l, 'linux.ip.Link'],
]) {
  const result = ingest(
    '  $ python3 vol.py -f test.raw ' +
      plugin +
      '\n\n    ' +
      header.replaceAll('\t', '   ') +
      '\n    ' +
      data.replaceAll('\t', '    '),
  )
  check(result)
  assert.equal(result.sourceMode, 'Command')
  assert.equal(result.counts.structure, 3)
  assert.equal(result.counts.parsed, 1)
}
const recorded = ingest('PID\tProcess\tArgs\n32\tpython\tpython vol.py -f sample.raw windows.psscan')
assert.equal(recorded.plugin, 'cmdline')
assert.equal(recorded.records.length, 1)
