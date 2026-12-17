// Localhost only. Synthetic fixture never touches a live browser profile.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  crypto = require('node:crypto'),
  assert = require('node:assert/strict')
const target = process.argv[2] || 'http://127.0.0.1:6971/'
assert.match(target, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/)
const size = Math.round(4.52 * 1048576),
  header = 'Offset\tName\n',
  rows = Math.floor((size - header.length) / 256)
const body = Array.from(
  { length: rows },
  (_, i) =>
    (
      '0x' +
      (i + 16384).toString(16) +
      '\tC:\\Synthetic\\' +
      (i % 25) +
      '\\' +
      crypto.createHash('sha256').update(String(i)).digest('hex') +
      '\\' +
      'lab-archive-' +
      i
    ).padEnd(251, 'x') + '.txt\n',
).join('')
const input = Buffer.from((header + body).trimEnd().padEnd(size - 1, 'x') + '\n')
assert.equal(input.length, size)
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  })
  const session = await browser.newBrowserCDPSession()
  const rss = async () => {
    const { processInfo } = await session.send('SystemInfo.getProcessInfo')
    let kb = 0
    for (const r of processInfo.filter((x) => x.type === 'renderer'))
      try {
        kb += +fs.readFileSync('/proc/' + r.id + '/status', 'utf8').match(/VmRSS:\s+(\d+)/)[1]
      } catch {}
    return Math.round(kb / 1024)
  }
  let timer
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(90000)
    await page.goto(target)
    await page.waitForSelector('#startHere')
    await page.context().setOffline(true)
    const modern = await page.evaluate(() => typeof verifyFile === 'function')
    const metrics = { modern, size, rows, idleRSS: await rss(), peakRSS: 0, peakImport: 0 }
    let importing = true
    timer = setInterval(async () => {
      try {
        const v = await rss()
        metrics.peakRSS = Math.max(metrics.peakRSS, v)
        if (importing) metrics.peakImport = Math.max(metrics.peakImport, v)
      } catch {}
    }, 50)
    await page.click('#import')
    await page.setInputFiles('#files', { name: 'filescan.tsv', mimeType: 'text/plain', buffer: input })
    const t = Date.now()
    await page.click('#add')
    await page.waitForSelector('#backup')
    metrics.importMs = Date.now() - t
    importing = false
    assert.equal(await page.evaluate(() => D.all.length), rows)
    if (modern) {
      const counts = await page.evaluate(() => C.files[0].counts)
      assert.equal(counts.total, rows + 1)
      assert.equal(counts.parsed, rows)
      assert.equal(await page.evaluate(() => D.all.at(-1).row), rows + 1)
    }
    for (const k of ['json', 'backup']) {
      const t = Date.now()
      const [file] = await Promise.all([page.waitForEvent('download'), page.click('#' + k)])
      const disk = await file.path()
      metrics[k + 'Ms'] = Date.now() - t
      metrics[k + 'Bytes'] = fs.statSync(disk).size
      if (modern && k === 'json') assert.ok(metrics.jsonBytes < 4096)
      if (modern && k === 'backup') {
        const raw = require('node:zlib').gunzipSync(fs.readFileSync(disk))
        assert.ok(raw.subarray(4 + raw.readUInt32BE(0)).equals(input))
      }
    }
    clearInterval(timer)
    console.log(JSON.stringify(metrics))
    if (modern) {
      page.setDefaultTimeout(7000)
      await page.click('[data-page="9"]')
      await page.locator('.table').evaluate((el) => (el.scrollTop = el.scrollHeight))
      await page.waitForFunction(
        (rows) => document.querySelector('#range').textContent.includes('–' + rows + ' of ' + rows + ''),
        rows,
      )
      assert.ok((await page.locator('tbody tr[data-i]').count()) <= 80)
      await page.click('[data-page="12"]')
      console.log('virtualization PASS')
    }
  } finally {
    clearInterval(timer)
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
