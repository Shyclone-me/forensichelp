const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  crypto = require('crypto')
const mode = process.argv[2] || 'portable'
const portable = mode==='portable', hosted = mode==='pages'
const standalone = require('node:path').resolve('portable.html')
const base = portable ? require('node:url').pathToFileURL(standalone).href :
  hosted ? 'https://shy.example.invalid/workbench/' : mode
if (!portable && !hosted) assert.match(base, /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/$/)
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    })
    const page = await context.newPage(),
      errors = [],
      requests = []
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (e) => {
      if (e.type() === 'error') {
        console.error(e.text())
        errors.push(e.text())
      }
    })
    await context.route('**/*', (route) => {
      const url = route.request().url()
      if (hosted && url===base && route.request().isNavigationRequest())
        return route.fulfill({path: standalone,contentType:'text/html; charset=utf-8'})
      if (url.startsWith('blob:') || (portable && url===base) || (!portable&&!hosted&&url.startsWith(base))) return route.continue()
      requests.push(url)
      return route.abort()
    })
    const ev = (s) => page.evaluate(s),
      click = (s) => page.click(s),
      go = (i) => click('[data-page="' + i + '"]'),
      fill = (id, v) => page.fill('#' + id, v)
    const wait = async (s) => {
      for (let i = 0; i < 100; i++) {
        if (await ev('!!D && (' + s + ')')) return
        await page.waitForTimeout(50)
      }
      throw Error('Timeout ' + s + ' ' + (await page.innerText('body')))
    }
    const download = async (s) => {
      const [f] = await Promise.all([page.waitForEvent('download'), click(s)])
      return fs.readFileSync(await f.path())
    }
    if(portable || hosted) await context.setOffline(true)
    await page.goto(base)
    await click('#win')
    await wait('D.processes.length===4')
    await page.screenshot({ path: '/tmp/shy-home.png' })
    await page.reload()
    await wait('D?.processes.length===4')
    await context.setOffline(true)
    await go(1)
    await wait("document.querySelectorAll('[data-node]').length===4")
    await page.screenshot({ path: '/tmp/shy-tree.png' })
    await click('#shut')
    assert.equal(await page.locator('[data-node]').count(), 1)
    await click('#openAll')
    await click('#orient')
    await click('#in')
    await click('#out')
    const before = await ev("document.getElementById('world').getAttribute('transform')")
    await page.locator('#map').click({ position: { x: 25, y: 30 } })
    assert.notEqual(await ev("document.getElementById('world').getAttribute('transform')"), before)
    await click('#fit')
    const zoom0 = await page.innerText('#scale')
    await page.hover('#canvas')
    await page.mouse.wheel(0, -70)
    await page.waitForTimeout(140)
    assert.notEqual(await page.innerText('#scale'), zoom0)
    const pos = await page.locator('#canvas').boundingBox()
    const startTransform = await ev("document.getElementById('world').getAttribute('transform')")
    await page.mouse.move(pos.x + 30, pos.y + 30)
    await page.mouse.down()
    await page.mouse.move(pos.x + 90, pos.y + 90)
    await page.mouse.up()
    assert.notEqual(await ev("document.getElementById('world').getAttribute('transform')"), startTransform)
    await click('#fit')
    await click('[data-node="1"] [data-toggle] circle')
    assert.equal(await page.locator('[data-node]').count(), 2)
    await fill('find', 'worker.exe')
    await click('#center')
    await click('#flagNode')
    await click('#branch')
    const svg = String(await download('#svg'))
    assert.ok(svg.includes('cache.exe') && svg.includes('worker.exe') && !svg.includes('agent.exe'))
    const png = await download('#png')
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    await click('#inspectNode')
    assert.match(await page.innerText('dialog'), /worker.exe/)
    await fill('notes', 'review')
    await click('#write')
    await go(2)
    assert.match(await page.innerText('#grid'), /Scan-only/)
    await click('tbody tr')
    await click('#locate')
    await wait('page===1')
    await go(3)
    await click('tbody tr')
    await click('#close')
    for (const i of [4, 8]) {
      await go(i)
      await click('#diagram summary')
      await click('#fit')
      assert.ok(String(await download('#svg')).includes('<svg'))
      await click('tbody tr')
      await click('#close')
    }
    await go(5)
    await click('#event')
    await fill('description', 'Test annotation')
    await click('#saveEvent')
    await wait('D.events.some(e=>e.event==="Test annotation")')
    await click('#bins button:not([disabled])')
    await click('#reset')
    await go(6)
    await click('tbody tr')
    await click('#jump')
    await click('#close')
    await go(7)
    await click('#regions button')
    await click('#close')
    await go(9)
    await click('tbody tr')
    await fill('hash', 'a'.repeat(64))
    await click('#write')
    await go(10)
    await click('#newIOC')
    await fill('iocValue', '192.0.2.99')
    await click('#addIOC')
    await click('tbody tr')
    await fill('category', 'Internal')
    await click('#write')
    await go(11)
    await click('#newRule')
    await fill('rn', 'Test literal')
    await fill('terms', 'worker.exe')
    await click('#saveRule')
    await wait('D.findings.some(f=>f.name==="Test literal")')
    await click('tbody tr')
    await page.selectOption('#decision', 'Investigate')
    await click('#write')
    await go(12)
    await click('tbody tr')
    await click('#verify')
    await wait('C.files[0].verified?.startsWith("Match")')
    await click('#close')
    console.log(
      'PASS graph navigation, SVG and PNG branches, inspector, timeline, modules, rules and digest verification',
    )
    const backup = await download('#backup')
    const unpacked = require('node:zlib').gunzipSync(backup)
    let bytePosition = 4 + unpacked.readUInt32BE(0)
    const json = JSON.parse(unpacked.subarray(4, bytePosition))
    for (const f of json.data.files) {
      const raw = unpacked.subarray(bytePosition, bytePosition + f.size)
      bytePosition += f.size
      for (const h of ['md5', 'sha256']) assert.equal(crypto.createHash(h).update(raw).digest('hex'), f[h])
    }
    assert.equal(bytePosition, unpacked.length)
    const inventory = JSON.parse(await download('#json'))
    assert.ok(inventory.every((f) => !('bytes' in f) && !('records' in f) && !('blob' in f)))
    await page.setInputFiles('#backupInput', {
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: backup,
    })
    await wait('C.name.endsWith("(restored)")&&page===0')
    assert.equal(await ev('D.processes.length'), 4)
    await go(13)
    for (const t of ['HTML', 'JSON', 'CSV', 'Markdown'])
      assert.ok(String(await download('#report' + t)).includes('worker.exe'))
    const docx = await download('#reportDOCX')
    assert.equal(docx.readUInt32LE(0), 0x04034b50)
    if (process.env.QA_OUTPUT) fs.writeFileSync(process.env.QA_OUTPUT + '/report.docx', docx)
    const popup = context.waitForEvent('page')
    await click('#reportPDF')
    const print = await popup
    await print.waitForLoadState('domcontentloaded')
    await print.locator('h1').waitFor({ timeout: 10000 })
    assert.match(await print.title(), /report/)
    const pdfPage = await context.newPage()
    await pdfPage.setContent(await print.content())
    const pdf = await pdfPage.pdf()
    await pdfPage.close()
    assert.equal(pdf.toString('ascii', 0, 4), '%PDF')
    if (process.env.QA_OUTPUT) fs.writeFileSync(process.env.QA_OUTPUT + '/report.pdf', pdf)
    await print.close()
    await go(14)
    await click('#estimate')
    await click('#manageLocal')
    await fill('cname', 'New case title')
    await click('#commit')
    page.once('dialog', (d) => d.accept('Independent capture'))
    await page.selectOption('#capture', 'new')
    await wait('D.all.length===0')
    await click('#import')
    await fill('paste', 'PID,PPID,ImageFileName\n992,0,<img src=x onerror=alert(1)>')
    await page.selectOption('#plugin', 'pslist')
    await click('#add')
    await wait('D.all.length===1')
    assert.equal(await ev('D.processes[0].related.length'), 0)
    await go(2)
    await click('tbody tr')
    assert.equal(await page.locator('img').count(), 0)
    await click('#close')
    await go(13)
    const report = String(await download('#reportHTML'))
    assert.ok(!report.includes('<img src=x') && report.includes('&lt;img'))
    await go(10)
    assert.ok(await ev('iocRows().some(x=>x.value==="worker.exe")'))
    await go(12)
    await click('#import')
    await page.setInputFiles('#files', ['samples/Linux-pslist.tsv', 'samples/Linux-psscan.tsv'])
    await click('#add')
    await wait('D.stats.Threads===1')
    assert.equal(await ev("D.stats['Unmatched leaders']"), 0)
    await go(2)
    await page.selectOption('#mode', 'Threads')
    assert.equal(await page.locator('tbody tr').count(), 1)
    await page.selectOption('#mode', 'Duplicate records')
    assert.equal(await page.locator('tbody tr').count(), 1)
    await go(1)
    await click('#threads')
    await wait('showThreads')
    await go(2)
    await click('#view details summary')
    await fill('multipstree', fs.readFileSync('samples/Linux-pstree.tsv', 'utf8'))
    await click('#multiAdd')
    await wait('D.processes.some(x=>x.sources.includes("pstree"))')
    assert.equal(await ev('D.stats.Threads'), 1)
    await go(12)
    await click('tbody tr')
    await click('#close')
    await click('#manage')
    await click('#archive')
    await wait('C.archived')
    await click('#manage')
    await click('#archive')
    await wait('!C.archived')
    page.once('dialog', (d) => d.accept('QA second case'))
    await page.selectOption('#cases', 'new')
    await wait('C.name==="QA second case"&&D.all.length===0')
    assert.equal(await ev('iocRows().length'), 0)
    await click('#lin')
    await wait('D.processes.length===4')
    await go(12)
    unpacked[unpacked.length - 1] ^= 1
    const bad = require('node:zlib').gzipSync(unpacked)
    const previous = await ev('C.id')
    await page.setInputFiles('#backupInput', {
      name: 'tamper.json',
      mimeType: 'application/json',
      buffer: bad,
    })
    await wait("document.getElementById('toast').innerText.includes('Digest mismatch')")
    assert.equal(await ev('C.id'), previous)
    await go(2)
    const raw =
      'PID,PPID,ImageFileName\n' +
      Array.from({ length: 10000 }, (_, i) => i + 1 + ',' + Math.floor((i + 1) / 2) + ',task' + i).join(
        '\n',
      )
    page.once('dialog', (d) => d.accept('Stress'))
    await page.selectOption('#capture', 'new')
    await wait('D.all.length===0')
    await click('#import')
    await page.setInputFiles('#files', {
      name: 'stress-pstree.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(raw),
    })
    const now = Date.now()
    await click('#add')
    await wait('D.processes.length===10000')
    await go(1)
    await fill('find', 'task9999')
    await wait("document.getElementById('selection').innerText.includes('task9999')")
    console.log('10k import, tree and search ms', Date.now() - now)
    await click('#fit')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.screenshot({ path: '/tmp/shy-mobile.png' })
    assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth'))
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [])
    console.log(
      'PASS offline persistence, restore, reports, isolated captures, untrusted text, multi-import, threads, duplicates, mobile width, no unexpected requests/errors',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
