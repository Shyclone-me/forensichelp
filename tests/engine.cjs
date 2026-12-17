const fs = require('fs'),
  assert = require('node:assert/strict'),
  vm = require('vm'),
  crypto = require('crypto')
const api = require('./runtime.cjs')
const { derive, ingest, viewOrder, viewTime, catalog, md5, samples, presets, diagram, nodeSet } = api
for (const len of [0, 3, 55, 56, 63, 64, 65, 9999]) {
  const b = crypto.randomBytes(len)
  assert.equal(md5(b), crypto.createHash('md5').update(b).digest('hex'))
}
for (const [os, data] of Object.entries(samples)) {
  const files = Object.entries(data).map(([plugin, text], i) => {
    assert.equal(fs.readFileSync('samples/' + os + '-' + plugin + '.tsv','utf8'), text)
    const auto = ingest(text)
    console.log(os, plugin, auto.plugin, auto.records.length, auto.warnings.length)
    if (!['modscan', 'psscan', 'pslist'].includes(plugin)) assert.equal(auto.plugin, plugin)
    const f = ingest(text, { plugin, os })
    assert.ok(f.records.length)
    return { ...f, id: 'source' + i }
  })
  const d = derive(files, presets)
  console.log(
    d.stats,
    d.findings.map((x) => x.name),
  )
  assert.equal(d.stats['Unique processes'], os === 'Linux' ? 3 : 4)
  assert.equal(d.stats.Threads, os === 'Linux' ? 1 : 0)
  assert.equal(d.stats.Duplicates, os === 'Linux' ? 1 : 0)
  assert.equal(d.stats['Unmatched leaders'], os === 'Linux' ? 0 : 1)
  assert.equal(d.stats.Inconsistent, 0)
  assert.equal(
    d.findings.some((x) => x.id === 'r0'),
    os === 'Windows',
  )
  assert.ok(d.all.find((x) => x.area === 'network').identity != null)
  const nodes = nodeSet(d)
  assert.equal(nodes.length, d.stats['Unique processes'])
  const tree = diagram(nodes, true, new Set([0]))
  assert.equal(tree.shown.length, 1)
  const branch = diagram(nodes, false, new Set(), 1, true)
  assert.ok(branch.shown.length >= 2)
  assert.ok(!branch.svg().includes('PID 1</text>'))
  assert.match(branch.svg(), /font-size="14"/)
}
for (const file of fs.readdirSync('lib/fixtures').filter((f) => f.startsWith('vol'))) {
  const auto = ingest(fs.readFileSync('lib/fixtures/' + file, 'utf8'))
  assert.equal(auto.plugin, 'pstree', file)
  assert.equal(auto.records.length, file.includes('linux') ? 8 : 6, file)
}
for (const file of fs.readdirSync('lib/fixtures/cross')) {
  const plugin = file.includes('psscan') ? 'psscan' : 'pslist'
  const r = ingest(fs.readFileSync('lib/fixtures/cross/' + file, 'utf8'), { plugin })
  assert.ok(
    r.records.every((x) => x.plugin === plugin && !x.quality),
    file + ' ' + JSON.stringify(r.warnings),
  )
}
const tree = ingest(samples.Linux.pstree)
assert.equal(tree.records[2].offset, '0xffff888803229000')
assert.equal(tree.records[2].offsetType, 'V')
assert.equal(ingest('vol -f IMAGE windows.psscan\n' + samples.Windows.psscan).plugin, 'psscan')
const scan = samples.Linux.psscan + '\n0xff22\t99999999\t99999999\t0\tbad\tTASK_RUNNING\nmalformed'
const quality = ingest(scan)
assert.ok(quality.records.at(-1).quality && quality.skipped)
const agg = (a, b) =>
  derive(
    [
      { id: 'a', ...ingest(a, { plugin: 'pslist' }) },
      { id: 'b', ...ingest(b, { plugin: 'psscan' }) },
    ],
    presets,
  )
const d = agg(samples.Linux.pslist, scan)
assert.equal(d.stats['Quality warnings'], 1)
assert.equal(d.stats['Unmatched leaders'], 0)
assert.equal(d.stats.Inconsistent, 0)
const dup = agg(
  samples.Windows.pslist,
  samples.Windows.psscan + '\n' + samples.Windows.psscan.split('\n').at(-1),
)
assert.equal(dup.stats.Duplicates, 1)
assert.equal(dup.stats.Inconsistent, 0)
assert.equal(dup.stats['Unmatched leaders'], 1)
const mis = agg(samples.Windows.pslist, samples.Windows.psscan.replace('agent.exe', 'agent2.exe'))
assert.equal(mis.stats.Inconsistent, 1)
assert.equal(
  viewOrder(viewTime('2024-01-10 13:10:00.001 UTC+0100'), viewTime('2024-01-10 12:10:00.001Z')),
  0,
)
assert.equal(
  ingest('[{"PID":7,"PPID":0,"ImageFileName":"x","Offset(V)":18446744073709551611}]', { plugin: 'pslist' })
    .records[0].offset,
  '18446744073709551611',
)
console.log('Regression assertions passed')
const manual = {
  'linux.ip.Addr':
    'NetNS|Index|Interface|MAC|Promiscuous|IP|Prefix|Scope Type|State\n1|2|eth0|00:11:22:33:44:55|False|192.0.2.1|24|global|UP',
  'linux.ip.Link':
    'NS|Interface|MAC|State|MTU|Qdisc|Qlen|Flags\n1|eth0|00:11:22:33:44:55|UP|1500|mq|1000|UP',
  psxview:
    'Offset(P)|Name|PID|pslist|psscan|thrdproc|pspcid|csrss|session|deskthrd|ExitTime\n0x41|note|81|True|True|True|True|True|True|True|-',
  pidhashtable: 'OFFSET|PID|TID|PPID|COMM\n0xffff0192|72|72|1|logger',
  netstat: samples.Windows.netscan,
  connections: 'Offset(V)|Local Address|Remote Address|Pid\n0xa0|10.0.0.2:200|192.0.2.5:443|80',
  connscan: 'Offset(P)|LocalAddress|RemoteAddress|PID\n0xa0|10.0.0.2:200|192.0.2.5:443|80',
  sockets:
    'Offset(V)|PID|Port|Proto|Protocol|Address|Create Time\n0xff|55|80|6|TCP|0.0.0.0|2020-02-03 14:03:00 UTC',
  sockscan:
    'Offset(P)|PID|Port|Proto|Protocol|Address|Create Time\n0xff|55|80|6|TCP|0.0.0.0|2020-02-03 14:03:00 UTC',
  linux_netstat: 'TCP 10.0.2.4:  337  192.0.2.3: 443 ESTABLISHED test/502',
  'linux.sockscan':
    'Sock Offset|Family|Type|Proto|Source Addr|Source Port|Destination Addr|Destination Port|State|Filter\n0xf4|AF_INET|STREAM|TCP|10.0.1.1|21|0.0.0.0|0|LISTEN|-',
  cmdscan: 'PID|Process|ConsoleInfo|Property|Address|Data\n777|cmd.exe|0xf0|History|0xf4|dir',
  consoles: 'PID|Process|ConsoleInfo|Property|Address|Data\n781|cli.exe|0x40|Title|0xf4|Terminal',
  envars: 'PID|Process|Block|Variable|Value\n610|desktop.exe|0x51|TEMP|C:\\Temp',
  privileges:
    'PID|Process|Value|Privilege|Attributes|Description\n456|lab.exe|5|SeDebugPrivilege|Enabled|Debug',
  psaux: 'PID|PPID|COMM|ARGS\n470|45|viewer|viewer hello',
  psenv: 'Name|Pid|Environment\nlab|606|TEST=1',
  'linux.envars': 'PID|PPID|COMM|KEY|VALUE\n89|7|shell|LANG|C',
  dlllist:
    'PID|Process|Base|Size|Name|Path|LoadCount|LoadTime|File output\n756|ui.exe|0x9000|1024|ui.dll|C:\\ui.dll|1|2021-11-02 11:00:30 UTC|Disabled',
  malfind:
    'PID|Process|Start|End|Path|Protection|Hexdump|Disasm|File output\n872|jit|0x4000|0x5000|-|rwx|00|-|Disabled',
  elfs: 'PID|Process|Start|End|File Path|File Output\n41|shell|0x200|0x400|/bin/shell|Disabled',
  proc_maps:
    'Offset|Pid|Name|Start|End|Flags|Pgoff|Major|Minor|Inode|File Path\n0x71|46|sys|0x3000|0x4000|r-x|0|8|1|46|/bin/sys',
  driverscan: 'Offset|Start|Size|Service Key|Driver Name|Name\n0xff|0x40|64|svc|sample|sample',
  ssdt: 'Index|Address|Module|Symbol\n2|0xff45|kernel|ReadFile',
  lsmod: 'ffff880000000abc testmod 16384',
  hidden_modules: 'Offset (V)|Name\n0xffff2041|testmod',
  check_modules: 'Module Address|Core Address|Init Address|Module Name\n0xffff2041|0xff32|0x0|testmod',
  check_syscall: 'Table Address|Table Name|Index|Handler Address|Handler Symbol\n0x918|sys|7|0x7400|read',
  check_idt: 'Index|Address|Module|Symbol\n8|0xaa|kernel|handler',
  modxview: 'Name|Address|In procfs|In sysfs|In scan|Taints\ntest|0x9000|False|True|True|-',
  filescan: 'Offset|Name\n0xa34|C:\\file.txt',
  'pagecache.Files':
    'SuperblockAddr|MountPoint|Device|InodeNum|InodeAddr|FileType|InodePages|CachedPages|FileMode|AccessTime|ModificationTime|ChangeTime|FilePath|InodeSize\n0xffff1|/|8:1|334|0x41|REG|1|1|0644|-|-|-|/var/test|42',
  info: 'Variable|Value\nKernel Base|0xf4',
}
for (const c of catalog) {
  const text =
    manual[c.plugin]?.replaceAll('|', '\t') || samples.Windows[c.plugin] || samples.Linux[c.plugin]
  assert.ok(text, c.plugin)
  const r = ingest(text, { plugin: c.plugin }).records[0]
  assert.ok(r, c.plugin)
  assert.equal(r.area, c.area)
  if (r.iface) assert.ok(r.mac)
  else if (r.area === 'network') assert.ok(r.local && r.localPort, c.plugin)
  if (r.area === 'memory') assert.ok(r.start, c.plugin)
  if (r.area === 'files') assert.ok(r.path, c.plugin)
  if (r.area === 'commands') assert.ok(r.command, c.plugin)
  if (r.area === 'process') assert.ok(r.pid != null && r.name, c.plugin)
  if (r.area === 'kernel') assert.ok(r.module || r.start, c.plugin)
}
console.log('PASS manual schema probes', catalog.length)
assert.equal(ingest(samples.Windows.psscan).plugin, 'enumeration')
assert.equal(ingest(samples.Windows.psscan, { filename: 'capture-psscan.txt' }).plugin, 'psscan')
assert.equal(ingest(samples.Windows.pslist, { filename: 'windows.pslist.csv' }).plugin, 'pslist')
assert.equal(ingest(samples.Linux.pstree, { plugin: 'pslist' }).records[2].offset, '0xffff888803229000')
assert.equal(ingest(samples.Linux.pstree.replace('** ', '**\t')).records[2].offset, '0xffff888803229000')
const multi = agg(
  samples.Windows.pslist,
  samples.Windows.psscan + '\n' + samples.Windows.psscan.split('\n').at(-1).replace('80104000', '999999'),
)
assert.equal(multi.stats.Inconsistent, 0)
assert.equal(multi.scanCandidates.length, 2)
assert.equal(multi.stats['Unmatched leaders'], 0)
const other = 'PID,PPID,ImageFileName,Offset(V),CreateTime,ExitTime\n'
const r = agg(
  other + '200,0,sample,0x123,2019-04-15 08:13:10 UTC,-',
  other + '200,0,sample,0x124,2020-04-15 08:13:10 UTC,-',
)
assert.equal(r.processes.length, 2)
assert.ok(r.processes.every((x) => x.reasons.some((s) => s.includes('reuse'))))
assert.equal(
  ingest(
    'Offset(P) Proto Local Address Foreign Address State Pid Owner Created\n0xff TCPv6 [::1]:251 [::1]:992 ESTABLISHED 211 host 2023-01-01 13:04:00 UTC',
  ).records[0].remote,
  '::1',
)
assert.equal(ingest('Unknown data\nhello').records.length, 0)
assert.equal(ingest('Name Pid Uid\nparent 200 1\n.child 300 1').records[1].ppid, 200)
assert.equal(
  ingest('PID,PPID,COMM\n98,1,abc\nbad\nPID,PPID,COMM\n99,98,def', { plugin: 'pstree' }).records.length,
  2,
)
const start = performance.now()
const many =
  'PID,PPID,ImageFileName\n' +
  Array.from({ length: 10000 }, (_, i) => i + 1 + ',' + Math.floor((i + 1) / 2) + ',task' + i).join('\n')
const input = ingest(many, { plugin: 'pstree' })
const t1 = performance.now()
const large = derive([{ id: 'stress', ...input }], presets)
const t2 = performance.now()
assert.equal(large.processes.length, 10000)
assert.equal(diagram(nodeSet(large)).shown.length, 10000)
console.log(
  '10k rows, parse / analyze / layout ms',
  Math.round(t1 - start),
  Math.round(t2 - t1),
  Math.round(performance.now() - t2),
  'peak RSS MiB',
  Math.round(process.resourceUsage().maxRSS / 1024),
)
const alt =
  'OFFSET (V)\tPID\tTID\tPPID\tCOMM\n0xffff800000000001\t40\t40\t0\tunit\n* 0xffff800000000002\t41\t41\t40\tmain\n** 0xffff800000000003\t41\t45\t40\tthread'
const altScan =
  'OFFSET (P)\tPID\tTID\tPPID\tCOMM\tEXIT_STATE\n0x501\t40\t40\t0\tunit\tTASK_RUNNING\n0x502\t41\t41\t40\tmain\tTASK_RUNNING\n0x505\t41\t49\t40\tthread\tTASK_RUNNING\n0x509\t59\t59\t41\tfinished\tEXIT_DEAD'
const combined = derive(
  [
    { id: 'tree', ...ingest(alt) },
    { id: 'scan', ...ingest(altScan) },
  ],
  presets,
)
assert.equal(combined.stats.Threads, 2)
assert.equal(combined.stats.Inconsistent, 0)
assert.equal(combined.stats['Unique processes'], 3)
assert.equal(combined.stats['Unmatched leaders'], 0)
assert.equal(combined.processes.find((p) => p.pid === 59).status, 'Terminated')
assert.ok(!combined.findings.some((r) => r.id === 'r0'))
const malformed = ingest(altScan.replace('0x509', '0xNOTHEX'))
assert.ok(malformed.records.at(-1).quality)
const cycle = derive(
  [{ id: 'c', ...ingest('PID,PPID,ImageFileName\n4,8,p\n8,4,q\n12,40,orphan', { plugin: 'pstree' }) }],
  presets,
)
assert.ok(cycle.processes.every((r) => r.parent === null))
assert.equal(cycle.processes.filter((r) => r.missing).length, 1)
assert.ok(cycle.findings.some((x) => x.id === 'r8'))
assert.equal(ingest('vol -f capture linux.pslist\n' + samples.Linux.pslist).sourceMode, 'Command')
assert.equal(ingest('vol -f capture linux.pstree\n' + alt).records[2].offsetType, 'V')
assert.equal(ingest('vol -f capture linux.psscan\n' + altScan).records[1].offsetType, 'P')
const win = agg(samples.Windows.pslist, samples.Windows.psscan.replace('Offset(P)', 'Offset(V)'))
assert.equal(win.stats.Inconsistent, 3)
assert.equal(
  ingest(
    'Offset\tModule Name\tCode Size\tTaints\tLoad Arguments\tFile Output\n0xffff6\tcore\t0x800\t-\t-\tDisabled',
  ).records[0].size,
  '0x800',
)
console.log(
  'PASS independent Linux leaders, threads, exited tasks, typed offsets, source declarations, cycles and malformed candidates',
)
