'use strict'
function grid(rows, cols, click, filter = [], name = 'records', root = $('grid'), onUpdate = null) {
  const entries = Object.entries(cols),
    cell = (r, k) => (typeof k === 'function' ? k(r) : r[k])
  let offset = 0,
    sort = -1,
    asc = 1,
    filtered = []
  const limit = 80
  root.innerHTML =
    '<div class="row bar"><input type="search" id="query" placeholder="Search records…" aria-label="Search records">' +
    filter
      .map(
        (key, i) =>
          '<select id="filter' +
          i +
          '" aria-label="' +
          esc(key) +
          '">' +
          options([
            ['', 'All · ' + key],
            ...[
              ...new Set(
                rows.map((r) => cell(r, cols[key])).filter((x) => x !== undefined && x !== '' && x != null),
              ),
            ].sort(),
          ]) +
          '</select>',
      )
      .join('') +
    '<label><input id="saved" type="checkbox"> Bookmarked</label><span class="push"></span>' +
    btn('CSV', 'csv') +
    btn('JSON', 'json') +
    '</div><div class="table"><table><thead><tr>' +
    entries.map(([h], i) => '<th tabindex="0" data-sort="' + i + '">' + esc(h) + '</th>').join('') +
    '</tr></thead><tbody></tbody></table></div><div class="row pager"><span id="range"></span><span class="push"></span>' +
    btn('Previous', 'prev') +
    btn('Next', 'next') +
    '</div>'
  const body = root.querySelector('tbody')
  const viewport = body.parentElement.parentElement
  let virtual = false
  viewport.onscroll = () => {
    if (!virtual) return
    const pos = Math.max(0, Math.floor(viewport.scrollTop / 41) - 12)
    if (Math.abs(pos - offset) >= 8) {
      offset = pos
      draw(true)
    }
  }
  function draw(scrolling = false) {
    virtual = filtered.length > 350
    const list = filtered.slice(offset, offset + limit)
    let html =
      list
        .map(
          (r, i) =>
            '<tr tabindex="0" data-i="' +
            i +
            '">' +
            entries
              .map(([h, k], j) => {
                const v = cell(r, k),
                  style = ['Status', 'Severity', 'Visibility'].includes(h)
                    ? String(v)
                        .toLowerCase()
                        .replace(/[^a-z-]/g, '')
                    : ''
                return (
                  '<td class="' +
                  style +
                  '">' +
                  (!j && annotation(r.key || r.id).flag ? '⚑ ' : '') +
                  esc(v == null || v === '' ? '—' : v) +
                  '</td>'
                )
              })
              .join('') +
            '</tr>',
        )
        .join('') ||
      '<tr><td colspan="' +
        entries.length +
        '" class="blank">No matching records. Check the capture and filters or import more evidence.</td></tr>'
    if (virtual) {
      const spacer = (n) =>
        '<tr aria-hidden="true"><td colspan="' +
        entries.length +
        '" style="height:' +
        Math.max(0, n * 41) +
        'px;padding:0;border:none"></td></tr>'
      html = spacer(offset) + html + spacer(filtered.length - offset - list.length)
    }
    body.innerHTML = html
    $('prev').hidden = $('next').hidden = virtual
    $('range').textContent = filtered.length
      ? offset + 1 + '–' + (offset + list.length) + ' of ' + filtered.length
      : '0 records'
    $('prev').disabled = !offset
    $('next').disabled = offset + limit >= filtered.length
    if (!scrolling) viewport.scrollTop = 0
    body.onclick = (e) => {
      const el = e.target.closest('tr[data-i]')
      if (el) click(list[+el.dataset.i])
    }
    body.onkeydown = (e) => {
      if (e.key === 'Enter') e.target.click()
    }
    if (!scrolling) onUpdate?.(filtered)
  }
  function apply() {
    const q = value('query').toLowerCase(),
      checks = filter.map((h, i) => [cols[h], value('filter' + i)])
    filtered = rows.filter(
      (r) =>
        (!$('saved').checked || annotation(r.key || r.id).bookmark) &&
        checks.every(([k, v]) => !v || String(cell(r, k)) === v) &&
        (!q ||
          entries.some(([, k]) =>
            String(cell(r, k) ?? '')
              .toLowerCase()
              .includes(q),
          ) ||
          r.raw?.toLowerCase().includes(q) ||
          annotation(r.key || r.id)
            .tags?.toLowerCase()
            .includes(q)),
    )
    if (sort >= 0) {
      const k = entries[sort][1],
        collator = new Intl.Collator(undefined, { numeric: true })
      filtered.sort((a, b) => {
        if (k === 'stamp')
          return (
            asc *
            (a.seconds - b.seconds || a.fraction.padEnd(9, '0').localeCompare(b.fraction.padEnd(9, '0')))
          )
        const left = String(cell(a, k) ?? ''),
          right = String(cell(b, k) ?? '')
        if (/^0x[0-9a-f]{1,16}$/i.test(left) && /^0x[0-9a-f]{1,16}$/i.test(right))
          return asc * Number(BigInt(left) - BigInt(right))
        return asc * collator.compare(left, right)
      })
    }
    offset = 0
    draw()
  }
  root.querySelectorAll('input,select').forEach((e) => (e.oninput = apply))
  root.querySelectorAll('th').forEach((th) => {
    th.onclick = () => {
      const i = +th.dataset.sort
      asc = sort === i ? -asc : 1
      sort = i
      apply()
    }
    th.onkeydown = (e) => {
      if (e.key === 'Enter') th.click()
    }
  })
  $('prev').onclick = () => {
    offset -= limit
    draw()
  }
  $('next').onclick = () => {
    offset += limit
    draw()
  }
  $('csv').onclick = async () => {
    await verifiedExport(
      ['indicators', 'case-search'].includes(name) ? C.files : inputs(),
      'CSV export · ' + name,
    )
    save(
      csv([
        [...Object.keys(cols), 'Case', 'Capture', 'Source reference', 'Notes'],
        ...filtered.map((r) => [
          ...entries.map(([, k]) => cell(r, k)),
          C.name,
          r.scopeId || cap,
          r.key || r.id,
          annotation(r.key || r.id).notes,
        ]),
      ]),
      'SHY-' + name + '.csv',
      'text/csv',
    )
  }
  $('json').onclick = async () => {
    await verifiedExport(
      ['indicators', 'case-search'].includes(name) ? C.files : inputs(),
      'JSON export · ' + name,
    )
    save(
      JSON.stringify(
        filtered.map((r) => ({
          ...(name === 'inventory' ? inventoryItem(r) : r),
          machine: r.machineName || capture().machine,
          case: C.id,
          capture: r.scopeId || cap,
          assessment: annotation(r.key || r.id),
        })),
        null,
        2,
      ),
      'SHY-' + name + '.json',
      'application/json',
    )
  }
  apply()
}
