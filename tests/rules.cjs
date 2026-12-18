const assert = require('node:assert/strict')
const {ingest, derive, presets} = require('./runtime.cjs')

// Each comparison varies one condition and also verifies disabled-rule behavior.
function source(plugin, rows, os='Windows') {
  const result = ingest(JSON.stringify(rows), {plugin, os})
  assert.equal(result.records.length, rows.length, plugin+' fixture lost rows')
  return result
}
function check(id, hits, controls) {
  const rule = presets.find(r => r.id === id)
  assert.ok(rule, id)
  const run = (sources, enabled) => derive(
    sources.map((s,i)=>({...s,id:'source-'+i})), [{...rule,enabled}]
  )
  const observed = run(hits,true)
  assert.ok(observed.findings.length,rule.name+' missed the positive example')
  for(const finding of observed.findings) {
    assert.equal(finding.id,id)
    assert.ok(observed.all.some(row=>row.key===finding.source && row.plugin===finding.plugin))
    assert.ok(finding.why && finding.benign && finding.next)
    assert.match(finding.confidence,/^(low|medium|high)$/)
    assert.match(finding.severity,/^(low|medium|high)$/)
  }
  assert.equal(run(controls,true).findings.length,0,rule.name+' matched the control')
  assert.equal(run(hits,false).findings.length,0,rule.name+' fired while disabled')
  console.log('PASS',id,rule.name)
}
const processRow = {PID:104,PPID:0,ImageFileName:'viewer.exe'}
const list = source('pslist',[processRow])
const scan = source('psscan',[processRow])
const extra = {...processRow,PID:108}
check('r0',[list,source('psscan',[extra])],[list,scan])
const image = (Path) => source('pslist',[{...processRow,Path}])
check('r1',[image('')],[image('C:\\Apps\\viewer.exe')])
const file = (Name) => source('filescan',[{Offset:'0x1200',Name}])
check('r2',[file('C:\\Temp\\updater.exe')],[file('C:\\Temp\\updater.txt')])
const region = (Flags,Path='/opt/agent') => source('proc.Maps',[
  {PID:141,Process:'agent',Start:'0x1000',End:'0x2000',Flags,Path}
],'Linux')
check('r3',[region('rwx')],[region('r-x')])
const conflict = source('psscan',[{...processRow,ImageFileName:'alternate.exe'}])
check('r4',[list,conflict],[list,scan])
const connection = (ForeignPort) => source('netscan',[
  {LocalAddr:'192.0.2.6',LocalPort:32123,ForeignAddr:'198.51.100.8',ForeignPort,Proto:'TCPv4'}
])
check('r5',[connection(4444)],[connection(443)])
const moduleView = (plugin,Name) => source(plugin,[{Name,Base:'0x3810',Size:'512'}])
const listed = moduleView('modules','unit.sys')
check('r6',[listed,moduleView('modscan','other.sys')],[listed,moduleView('modscan','unit.sys')])
const lifetime = (ExitTime) => source('psscan',[
  {...processRow,CreateTime:'2025-03-01 01:00:00 UTC',ExitTime}
])
check('r7',[lifetime('2025-03-01 00:59:00 UTC')],[lifetime('2025-03-01 01:01:00 UTC')])
const family = (ImageFileName) => source('pslist',[
  {...processRow,ImageFileName},{PID:108,PPID:104,ImageFileName:'powershell.exe'}
])
check('r8',[family('winword.exe')],[family('terminal.exe')])
const access = (Attributes) => source('privileges',[
  {PID:104,Process:'viewer.exe',Privilege:'SeDebugPrivilege',Attributes}
])
check('r9',[access('Enabled')],[access('Disabled')])
const named = (ImageFileName) => source('pslist',[{...processRow,ImageFileName}])
check('r10',[named('svch0st.exe')],[named('svchost.exe')])
const command = (Args) => source('cmdline',[{PID:104,Process:'viewer.exe',Args}])
check('r11',[command('tool -EncodedCommand')],[command('tool --help')])
const mapping = {PID:104,Process:'viewer.exe',Start:'0x200',End:'0x400',Protection:'r-x'}
check('r12',[source('malfind',[mapping])],[source('vadinfo',[mapping])])
check('r13',[image('C:\\Downloads\\viewer.exe')],[image('C:\\Apps\\viewer.exe')])
check('r14',[region('r-x','/opt/.private/app')],[region('r-x','/opt/private/app')])
check('r15',[image('C:\\Apps\\other.exe')],[image('C:\\Apps\\VIEWER.EXE')])
const listener = (LocalAddr) => source('netscan',[
  {PID:104,LocalAddr,LocalPort:31337,Proto:'TCPv4',State:'LISTENING'}
])
check('r16',[listener('0.0.0.0')],[listener('127.0.0.1')])
check('r17',[region('r-x','/opt/lib.so (deleted)')],[region('rw-','/opt/lib.so (deleted)')])
const twoListed = source('pslist',[processRow,extra])
check('r18',[twoListed,scan],[twoListed])
check('r19',[region('r--','/etc/cron.d/agent')],[region('r--','/etc/agent.conf')])
