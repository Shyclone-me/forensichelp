const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = name => fs.readFileSync(require('node:path').join(__dirname,name),'utf8');
const parse = require('node:vm').runInThisContext(read('cross-parser.js') + '\nparseView');
for (const version of [2,3]) for (const os of ['Windows','Linux']) for (const side of ['pslist','psscan']) {
  const file = 'fixtures/cross/vol'+version+'-'+os.toLowerCase()+'-'+side+'.txt';
  const txt = read(file), scan = side === 'psscan', linux = os === 'Linux';
  for (const input of [txt,txt.replaceAll('\t','   ')]) {
    const {records:r,format,warnings} = parse(input);
    assert.deepEqual(warnings,[]);
    assert.equal(format,'Volatility '+version+' · '+os);
    assert.equal(r.length,version === 3 && scan ? (linux ? 5 : 4) : 3);
    assert.equal(r[0].pid,linux ? 1 : 4);
    assert.equal(r[0].ppid,0);
    assert.equal(r[0].os,os);
    assert.equal(r[0].offsetType,linux && version === 2 ? '' : scan && (linux || version === 2) ? 'P' : 'V');
    assert.equal(r[0].tid,linux && version === 3 ? 1 : null);
    if (version === 3 && linux && scan) {
      assert.equal(r[3].exitState,'EXIT_ZOMBIE');
      assert.equal(r[4].tid,497);
      assert.equal(r[4].pid,495);
      assert.equal(r[4].name,'helper thread');
      assert.equal(r[0].created,'');
    } else assert.equal(r[0].created,'2024-05-02 16:31:20'+(version===2?' UTC+0000':'.000000 UTC'));
    if (scan && !linux) {
      assert.equal(r.at(-1).name,'old tool.exe');
      assert.match(r.at(-1).exited,/16:31:30/);
    }
  }
  console.log('PASS',file);
}
const csv = parse('TreeDepth,PID,PPID,ImageFileName,Offset(V),CreateTime,ExitTime\n0,42,4,"a,b""c\nd",0xabcdef,2024-05-02 16:31:20 UTC,N/A');
assert.deepEqual(csv.warnings,[]);
assert.equal(csv.records[0].name,'a,b"c\nd');
assert.equal(csv.records[0].exited,'');
assert.equal(csv.records[0].offsetType,'V');
const json = parse('[{"PID":4,"PPID":0,"Offset(V)":18446744073709551614,"ImageFileName":"System","ExitTime":null}]');
assert.equal(json.records[0].offset,'18446744073709551614');
assert.equal(json.records[0].exited,'');
const legacy = parse('{"columns":["Offset","Name","Pid","Uid","Gid","DTB","StartTime"],"rows":[[12288,"bash",196,1001,1001,512,"-"]]}');
assert.equal(legacy.records[0].ppid,null);
assert.equal(legacy.records[0].name,'bash');
assert.equal(legacy.records[0].created,'');
assert.equal(parse(' | PID | PPID | ImageFileName | Offset(P)\n | 4 | 0 | System | 0xff').records[0].offsetType,'P');
const blank = parse('Offset(P) Name PID PPID PDB Time created Time exited\n0xff abc 99 1 0xa0                                2024-05-02 16:31:22 UTC+0000');
assert.equal(blank.records[0].created,'');
assert.match(blank.records[0].exited,/16:31:22/);
const bad = parse('PID,PPID,ImageFileName\n42,1,test\n42,1,duplicate\nbad\n?,42,oops\n43,99,<script>alert(1)</script>\n44,0,"bad');
assert.equal(bad.records.length,3);
assert.equal(bad.records[2].name,'<script>alert(1)</script>');
assert.equal(bad.warnings.length,3);
assert.equal(parse('PID\tPPID\tImageFileName\n\t11\t22').records.length,0);
assert.equal(parse('[{"pid":').records.length,0);
assert.equal(parse('PID PPID ImageFileName\n'+Array.from({length:25000},(_,i)=>i+' 0 test').join('\n')).records.length,25000);
console.log('PASS cross-view CSV, JSON, pipe, missing creation, malformed, repeated IDs and 25,000 rows');
