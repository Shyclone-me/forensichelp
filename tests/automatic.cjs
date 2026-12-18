// A single row can have a shared schema. Never treat the label as conclusive.
const assert = require('node:assert/strict')
const {catalog,ingest} = require('./runtime.cjs')
const uncertain = {
  pstree: ['enumeration','pstree'],
  pslist: ['enumeration'], psscan: ['enumeration'],
  pidhashtable: ['pstree','enumeration','pidhashtable'],
  netstat: ['netscan','netstat'], consoles: ['cmdscan','consoles'],
  modscan: ['modules','modscan'], hidden_modules: ['unknown','hidden_modules'],
  check_idt: ['ssdt','check_idt']
}
let total=0, exact=0
for(const {plugin} of catalog) {
  const cases=require('./contracts/'+plugin+'.json')
  for(const [format,spec] of Object.entries(cases)) {
    const input=typeof spec.input==='string'?spec.input:JSON.stringify(spec.input)
    const f=ingest(input)
    const choices=uncertain[plugin]||[plugin]
    assert.ok(choices.includes(f.plugin),plugin+' '+format+' inferred '+f.plugin)
    if(f.plugin===plugin){
      exact++
      assert.equal(f.records.length,1,plugin+' '+format)
    }
    assert.equal(f.counts.total,f.counts.structure+f.counts.parsed+f.counts.partial+f.counts.unparsed)
    total++
  }
}
assert.equal(total,4*catalog.length)
console.log('Header detection on synthetic inputs:',exact,'exact labels among',total,'tables')
