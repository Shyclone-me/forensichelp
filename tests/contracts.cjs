// Synthetic renderer contracts. The expected fields are independent of ingest().
const fs = require('node:fs')
const assert = require('node:assert/strict')
const {catalog,ingest,derive} = require('./runtime.cjs')
const formats = ['tsv','csv','json','terminal']
let count = 0
for (const {plugin,area} of catalog) {
  if (process.argv[2] && process.argv[2] !== plugin) continue
  const filename='tests/contracts/'+plugin+'.json'
  if (!fs.existsSync(filename) && process.env.SHY_PARTIAL) continue
  const cases = JSON.parse(fs.readFileSync(filename,'utf8'))
  for (const format of formats) {
    const spec=cases[format]
    if (!spec && process.env.SHY_PARTIAL) continue
    const message = plugin+' '+format
    assert.ok(spec,message)
    const text = format==='json'?JSON.stringify(spec.input):spec.input
    const f = ingest(text,{plugin})
    const c=f.counts
    assert.equal(c.parsed+c.partial+c.unparsed+c.structure,c.total,message)
    assert.equal(c.total,format==='terminal'?5:format==='json'?1:2,message)
    assert.equal(f.records.length,1,message)
    const [r]=f.records
    assert.equal(r.plugin,plugin,message)
    assert.equal(r.area,area,message)
    assert.equal(r.row,format==='terminal'?5:format==='json'?1:2,message)
    for(const [key,value] of Object.entries(spec.expect)){
      const actual=key.startsWith('fields.')?r.fields[key.slice(7)]:r[key]
      assert.deepEqual(actual,value,message+' '+key)
    }
    if(format==='terminal'){
      assert.equal(c.unparsed,1,message)
      const broken=f.review.find(x=>x.row===4)
      assert.equal(broken.raw,spec.damage,message)
      assert.equal(broken.status,'unparsed',message)
    } else {
      assert.equal(c.unparsed,0,message)
      assert.equal(f.sourceMode,'Manual',message)
    }
    const model=derive([{...f,id:'fixture',label:filename}],[])
    assert.equal(model.all[0].key,'fixture.0',message)
    assert.equal(model.all[0].raw,r.raw,message)
    count++
  }
}
assert.ok(count>0 || process.env.SHY_PARTIAL)
console.log('PASS',count,'renderer contracts')
