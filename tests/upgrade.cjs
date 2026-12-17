const fs = require('node:fs'),
  crypto = require('node:crypto'),
  assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:6971/'
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/)
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
  try {
    const ctx = await b.newContext({ timezoneId: 'Asia/Kathmandu', acceptDownloads: true })
    const p = await ctx.newPage(),
      errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await ctx.route('**/*', (r) =>
      r.request().url().startsWith(base) || r.request().url().startsWith('blob:')
        ? r.continue()
        : r.abort(),
    )
    const wait = async (s) => {
      for (let i = 0; i < 150; i++) {
        if (await p.evaluate('!!D && (' + s + ')')) return
        await p.waitForTimeout(40)
      }
      throw Error('timeout ' + s + ' ' + errors + ' ' + (await p.innerText('body')).slice(-220))
    }
    const click = (s) => p.click(s),
      go = (i) => click('[data-page="' + i + '"]')
    const download = async (s) => {
      const [file] = await Promise.all([p.waitForEvent('download'), click(s)])
      return fs.readFileSync(await file.path())
    }
    const fileInput = (sel, body, name) =>
      p.setInputFiles(sel, { name, mimeType: 'text/plain', buffer: Buffer.from(body) })
    const src = Buffer.from(
      'PID\tPPID\tImageFileName\tOffset(V)\tCreateTime\r\n120\t0\tlab.exe\t0xffff239b7a100000\t2025-02-12 15:45:59.012300 UTC\r\n',
    )
    const hashes = Object.fromEntries(
      ['md5', 'sha256'].map((k) => [k, crypto.createHash(k).update(src).digest('hex')]),
    )
    const id = crypto.randomUUID(),
      cap = crypto.randomUUID(),
      fid = crypto.randomUUID()
    const legacy = {
      name: 'Legacy',
      id,
      archived: false,
      captures: [{ name: 'Legacy capture', id: cap }],
      events: [],
      rules: [],
      iocs: [],
      annotations: { [fid + '.1']: { notes: 'Original annotation' }, [fid + '.0']: { notes: 'Unmatched' } },
      files: [
        {
          id: fid,
          label: 'old.txt',
          cap,
          meta: { plugin: 'pslist' },
          ...hashes,
          records: [{ row: 1 }, { row: 2 }],
          bytes: Array.from(src),
        },
      ],
    }
    await p.goto(base + 'README.md')
    await p.evaluate(
      (c) =>
        new Promise((ok, fail) => {
          const open = indexedDB.open('shy-workbench', 1)
          open.onupgradeneeded = () => open.result.createObjectStore('cases', { keyPath: 'id' })
          open.onsuccess = () => {
            const t = open.result.transaction('cases', 'readwrite')
            c.files[0].bytes = Uint8Array.from(c.files[0].bytes)
            t.objectStore('cases').put(c)
            t.oncomplete = () => {
              open.result.close()
              ok()
            }
            t.onerror = fail
          }
        }),
      legacy,
    )
    await p.goto(base)
    await wait('D?.all.length===1')
    assert.equal(await p.evaluate('C.storageVersion'), 2)
    assert.equal(await p.evaluate('annotation(D.all[0].key).notes'), 'Original annotation')
    assert.equal(
      await p.evaluate("tx('readonly',s=>s.get(C.id)).then(x=>!x.files[0].records&&!x.files[0].bytes)"),
      true,
    )
    assert.equal(await p.evaluate('artifact(C.files[0]).then(x=>x.records[0].name)'), 'lab.exe')
    await ctx.setOffline(true)
    await p.evaluate(() => Promise.all([persist('First change'), persist('Second change')]))
    assert.equal(
      await p.evaluate(
        "tx('readonly',s=>s.get(C.id)).then(c=>c.audit.slice(-2).map(a=>a.action).join(','))",
      ),
      'First change,Second change',
    )
    await go(12)
    await click('tbody tr')
    assert.match(await p.innerText('dialog'), /Unmatched historical entries/)
    assert.ok((await download('#original')).equals(src))
    await click('#close')
    await go(5)
    await p.selectOption('#timeMode', 'Local')
    assert.match(await p.innerText('tbody'), /21:30:59.012300 UTC\+05:45/)
    await p.selectOption('#timeMode', 'UTC')
    assert.match(await p.innerText('tbody'), /15:45:59.012300 UTC/)
    await click('tbody tr')
    await click('#goSource')
    await click('#close')
    await click('#manage')
    await p.fill('#machine', 'host-A')
    await click('#commit')
    await go(12)
    await click('#import')
    const ip =
      'NetNS\tIndex\tInterface\tMAC\tPromiscuous\tIP\tPrefix\tScope Type\tState\n4\t7\tlan0\t02:00:00:11:22:33\tFalse\t192.0.2.32\t24\tglobal\tUP\n4\t8\tlan1\ninvalid\n'
    await fileInput('#files', ip, 'cmdline.txt')
    await click('#add')
    await wait('C.files.length===2&&page===12&&!modal.open')
    assert.equal(await p.evaluate('C.files[1].plugin'), 'linux.ip.Addr')
    await click('tbody tr:nth-child(2)')
    await click('#reviewRows')
    assert.match(await p.innerText('#issuesList'), /2 matching rows/)
    await p.selectOption('#disposition', 'unparsed')
    await click('#issuesList summary')
    await click('#issuesList button')
    await p.fill('#notes', 'manual row review')
    await click('#write')
    await click('#allRows')
    await p.fill('#query', 'manual row review')
    assert.equal(await p.locator('tr[data-i]').count(), 1)
    await click('#caseSearch')
    await p.waitForSelector('#filter2')
    assert.equal(await p.locator('tr[data-i]').count(), 1)
    await click('#inventoryBack')
    await click('#compareFiles')
    await click('#diff')
    await p.waitForSelector('#diffRows .stats')
    await click('#close')
    await click('#audit')
    assert.match(await p.innerText('#logRows'), /Compared sources/)
    await click('#close')
    await go(4)
    assert.match(await p.innerText('tbody'), /lan0/)
    await go(12)
    await click('#import')
    await fileInput('#files', src, 'pslist.txt')
    await click('#add')
    await wait('C.files.length===3&&!modal.open')
    assert.equal(
      await p.evaluate(
        "recordCountForTest=()=>new Promise(ok=>{const q=db.transaction('originals').objectStore('originals').count();q.onsuccess=()=>ok(q.result)});recordCountForTest()",
      ),
      2,
    )
    const pack = await download('#backup')
    await fileInput('#backupInput', pack, 'restore.shy.gz')
    await wait('C.name.includes("restored")&&D.all.length===4')
    assert.equal(await p.evaluate('capture().machine'), 'host-A')
    await go(12)
    await click('#audit')
    await click('#close')
    p.once('dialog', (d) => d.accept('Other image'))
    await p.selectOption('#capture', 'new')
    await wait('D.all.length===0')
    await go(12)
    await click('#allRows')
    await p.fill('#query', 'lab.exe')
    await click('#caseSearch')
    await p.waitForSelector('#filter2')
    assert.equal(await p.locator('tr[data-i]').count(), 2)
    assert.equal(await p.evaluate('D.processes.length'), 0)
    await click('tr[data-i="0"]')
    await p.waitForSelector('#source')
    assert.equal(await p.evaluate('capture().machine'), 'host-A')
    assert.equal(await p.evaluate('D.processes.length'), 1)
    await click('#close')
    const prev = await p.evaluate('C.id')
    const obj = { schema: 'SHY-1', data: legacy }
    obj.data.files[0].base64 = src.toString('base64')
    await fileInput('#backupInput', JSON.stringify(obj), 'legacy.json')
    await wait('C.id!=="' + prev + '"&&C.files.length===1&&page===0')
    await go(12)
    await p.evaluate(
      () =>
        new Promise((ok) => {
          const t = db.transaction('originals', 'readwrite')
          t.objectStore('originals').put(new Blob(['altered']), [C.id, C.files[0].sha256])
          t.oncomplete = ok
        }),
    )
    assert.match(await p.evaluate("verifyFile(C.files[0]).then(()=>'',e=>e.message)"), /Digest mismatch/)
    await click('tbody tr')
    await click('#verify')
    await wait('C.files[0].verified.startsWith("Mismatch")')
    assert.deepEqual(errors, [])
    console.log(
      'PASS v1 migration, legacy restore, byte fidelity, audit, machine, timezone, row review, cross-source search, comparison, deduplicated backup and corrupt-original rejection',
    )
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
