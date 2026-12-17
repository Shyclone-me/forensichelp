'use strict'
async function indicators() {
  view.textContent = 'Loading case indicators…'
  if (!(await ensureIndicators()) || page !== 10) return
  const rows = iocRows()
  view.innerHTML =
    '<div class="row bar">' +
    btn('New indicator', 'newIOC', true) +
    btn('Import list', 'importIOC') +
    '<input type="file" hidden id="iocFile"></div><p>Case-wide candidates include all captures. Automatically extracted strings require validation. Import a JSON array or CSV with Type and Value columns.</p><div id="grid"></div>'
  function add(type, v) {
    if (!types.includes(type) || !v) return false
    const length = { MD5: 32, 'SHA-1': 40, 'SHA-256': 64 }[type]
    if (length && (v.length !== length || !/^[a-f0-9]+$/i.test(v))) return false
    if (type === 'IPv4' && (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(v) || v.split('.').some((p) => +p > 255)))
      return false
    if (type === 'IPv6') {
      try {
        v = new URL('http://[' + v + ']/').hostname.slice(1, -1)
      } catch {
        return false
      }
    }
    if (!C.iocs.some((x) => x.type === type && x.value === v)) C.iocs.push({ type, value: v })
    return true
  }
  $('newIOC').onclick = () => {
    dialog(
      'Add case indicator',
      select('Type', 'type', types) + field('Value', 'iocValue') + btn('Add', 'addIOC', true),
    )
    $('addIOC').onclick = async () => {
      if (add(value('type'), value('iocValue'))) {
        await persist('Created indicator')
        go(10)
      } else notice('Enter a valid value for the selected type.')
    }
  }
  $('importIOC').onclick = () => $('iocFile').click()
  $('iocFile').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const s = (await file.text()).trim()
    const items = s.startsWith('[')
      ? JSON.parse(s)
      : s.split(/\r?\n/).map((line) => {
          const cells = csvRow(line, ',') || []
          return { type: cells[0], value: cells[1] }
        })
    let count = 0
    for (const r of items) if (r && add(r.type || r.Type, String(r.value || r.Value || '').trim())) count++
    await persist('Imported indicator list')
    go(10)
    notice(count + ' valid indicator rows. Duplicates combined.')
  }
  grid(
    rows,
    {
      Type: 'type',
      Value: 'value',
      Status: 'status',
      Category: 'category',
      Confidence: 'confidence',
      References: (r) => r.sources.length,
      Provenance: (r) => r.sources.join(' '),
    },
    (r) => {
      const list = r.sources.map((key) => {
        const [id, i] = key.split('.'),
          f = C.files.find((x) => x.id === id)
        return f
          ? [
              C.captures.find((c) => c.id === f.cap).name,
              f.label,
              f.plugin,
              'row ' + (cache.get(key)?.row ?? f.refs?.[i]),
            ].join(' · ')
          : 'Manual'
      })
      dialog(
        r.value,
        dl({ Type: r.type, References: list.join('\n') || 'Manual' }) +
          select(
            'Assessment',
            'assessment',
            ['Observed', 'Under review', 'Confirmed malicious', 'Benign'],
            r.status,
          ) +
          select('Confidence', 'confidence', ['Unrated', 'Low', 'Medium', 'High'], r.confidence) +
          field('Category', 'category', r.category) +
          markForm(r.key),
      )
      markBind(r.key, () => ({
        category: value('category'),
        confidence: value('confidence'),
        status: value('assessment'),
      }))
    },
    ['Type', 'Status', 'Category', 'Confidence'],
    'indicators',
  )
}
