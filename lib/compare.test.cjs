// No browser, filesystem evidence, or dependencies required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync(require('node:path').join(__dirname,'compare.js'),'utf8');
const {compareViews:compare,comparisonTree:tree} = require('node:vm').runInThisContext(src+'\n;({compareViews,comparisonTree})');
const record = (pid,overrides={})=>({pid,name:'app'+pid,ppid:0,created:'2024-01-01 01:30:00 UTC+0130',
  offset:'0xFFFFFFFFFFFFFFFE',offsetType:'V',...overrides});
const status = (a,b)=>compare(a,b).map(r=>r.status);
assert.deepEqual(status([],[]),[]);
const r = record(1);
assert.deepEqual(status([r,record(2),record(3)],[record(3),r,record(4)]),['Visible','List-only','Visible','Scan-only']);
for (const overrides of [
  {created:'2024-01-01T00:00:00.000000Z'},
  {created:'2024-01-01 00:00:00 UTC'},
  {created:'2024-01-01T05:45:00+05:45'},
  {offset:'18446744073709551614'},
  {offset:'0x123',offsetType:'P'},
  {offset:'0x123',offsetType:''},
  {ppid:null,created:'',offset:'',exited:'N/A'},
  {exitState:'TASK_RUNNING',tid:1},
  {exited:'1601-01-01 00:00:00 UTC'},
  {os:'Windows',name:'APP1'}
]) assert.deepEqual(status([r],[record(1,overrides)]),['Visible']);
for (const overrides of [{name:'other'},{ppid:11},{offset:'0xFFFFFFFFFFFFFFFF'},{name:'APP1',os:'Linux'}]) {
  assert.deepEqual(status([r],[record(1,overrides)]),['Inconsistent']);
}
for (const overrides of [{exited:'2024-01-01 12:30:00 UTC'},...['EXIT_DEAD','EXIT_TRACE','EXIT_ZOMBIE'].map(exitState=>({exitState}))]) {
  assert.deepEqual(status([],[record(1,overrides)]),['Terminated']);
  assert.deepEqual(status([r],[record(1,overrides)]),['Terminated']);
}
assert.deepEqual(status([r],[record(1,{tid:20})]),['List-only','Scan-only']);
assert.deepEqual(status([r,record(1,{tid:20})],[record(1,{tid:20}),r]),['Visible','Visible']);
const old = record(1,{created:'2023-01-01 00:00:00 UTC',exited:'2023-01-01 00:01:00 UTC'});
assert.deepEqual(status([r],[old]),['List-only','Terminated']);
assert.deepEqual(status([r],[old,r]),['Visible','Terminated']);
assert.deepEqual(status([r,r],[r]),['Inconsistent','Inconsistent','Inconsistent']);
assert.deepEqual(status([r],[r,r]),['Inconsistent','Inconsistent','Inconsistent']);
const child = record(2,{ppid:1});
assert.deepEqual(tree(compare([r,child],[r,old,child])).nodes.map(n=>n.parent),[null,0,null]);
assert.equal(tree(compare([r,child],[r,record(2,{ppid:9})])).nodes[1].parent,null);
assert.equal(tree(compare([r,child,r],[])).nodes[1].parent,null);
assert.equal(tree(compare([record(1,{tid:20}),child],[])).nodes[1].parent,null);
assert.equal(tree(compare([old,child],[])).nodes[1].parent,null);
assert.deepEqual(tree(compare([record(1,{ppid:2}),child],[])).nodes.map(n=>n.parent),[null,null]);
const many = Array.from({length:25000},(_,i)=>record(i+1,{ppid:i}));
const paired = compare(many,[...many].reverse());
assert.equal(paired.length,25000);
assert.ok(paired.every(r=>r.status==='Visible' && r.list.pid===r.scan.pid));
assert.equal(tree(paired).nodes.at(-1).parent,24998);
const repeated = Array(10000).fill(record(2));
assert.equal(compare(repeated,repeated).length,20000);
console.log('PASS cross-view matching, statuses, timing, offsets, Linux threads, duplicates, PID reuse and large datasets');

const read = f=>fs.readFileSync(require('node:path').join(__dirname,f),'utf8');
const parse = require('node:vm').runInThisContext(read('cross-parser.js')+'\nparseView');
for (const [name,expected] of Object.entries({
  'vol2-windows':['Visible','Visible','List-only','Terminated'],
  'vol2-linux':['Visible','Visible','List-only','Scan-only'],
  'vol3-windows':['Visible','Visible','Inconsistent','Terminated'],
  'vol3-linux':['Visible','Visible','Visible','Terminated','Scan-only']
})) {
  const source = side=>parse(read('fixtures/cross/'+name+'-'+side+'.txt'));
  const list = source('pslist'), scan = source('psscan');
  assert.deepEqual(list.warnings,[]);
  assert.deepEqual(scan.warnings,[]);
  const rows = compare(list.records,scan.records);
  assert.deepEqual(rows.map(r=>r.status),expected);
  if (name==='vol3-linux') assert.equal(rows[4].scan.tid,497);
  if (name==='vol3-windows') assert.equal(tree(rows).nodes[2].parent,null);
  console.log('PASS comparison fixtures',name);
}
