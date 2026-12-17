'use strict'
function timeline(only = null) {
  view.innerHTML =
    '<div class="row bar">' +
    select('Display time', 'timeMode', ['Original', 'UTC', 'Local']) +
    field('From · UTC', 'from', '', 'datetime-local') +
    field('Through · UTC', 'to', '', 'datetime-local') +
    btn('Reset zoom', 'reset') +
    btn('Add event', 'event', true) +
    '</div><p>Click a time bin to zoom. Unspecified zones are plotted at their written clock time. Treat cross-zone ordering as uncertain.</p><div id="bins" class="timeline"></div><p id="period"></p><div id="grid"></div>'
  let zoom = null
  function redraw() {
    const time = (id) => (value(id) ? Date.parse(value(id) + 'Z') / 1000 : null)
    const a = zoom?.[0] ?? time('from') ?? -Infinity,
      b = zoom?.[1] ?? time('to') ?? Infinity
    const list = D.events.filter(
      (e) => (only == null || e.identity === only) && e.seconds >= a && e.seconds <= b,
    )
    grid(
      list,
      {
        Timestamp: 'stamp',
        'Displayed time': (r) => clockLabel(r, value('timeMode')),
        Basis: 'kind',
        Zone: 'zone',
        Category: 'category',
        PID: 'pid',
        Event: 'event',
        Source: 'plugin',
      },
      (e) => {
        dialog(
          e.event,
          dl({
            Timestamp: e.stamp,
            Zone: e.zone,
            Basis: e.kind,
            Plugin: e.plugin,
            Source: e.source,
            PID: e.pid,
          }) +
            (e.source ? btn('Source record', 'goSource') : '') +
            (e.identity != null ? btn('Related process', 'related') : '') +
            markForm(e.key),
        )
        if ($('goSource')) $('goSource').onclick = () => showRecord(e.source)
        if ($('related')) $('related').onclick = () => inspect(e.identity)
        markBind(e.key)
      },
      ['Category', 'Basis'],
      'timeline',
      $('grid'),
      (rows) => {
        $('bins').innerHTML = ''
        $('period').textContent = ''
        if (!rows.length) return
        const min = rows.reduce((s, r) => Math.min(s, r.seconds), Infinity),
          max = rows.reduce((s, r) => Math.max(s, r.seconds), -Infinity)
        const width = Math.max(1, Math.ceil((max - min + 1) / 32)),
          bins = Array(32).fill(0)
        rows.forEach((r) => bins[Math.floor((r.seconds - min) / width)]++)
        $('period').textContent =
          new Date(min * 1000).toISOString() + ' — ' + new Date(max * 1000).toISOString()
        $('bins').innerHTML = bins
          .map(
            (count, i) =>
              '<button data-bin="' +
              i +
              '" title="' +
              count +
              ' events · ' +
              new Date((min + i * width) * 1000).toISOString() +
              '" style="height:' +
              (count * 100) / Math.max(...bins) +
              '%" ' +
              (count ? '' : 'disabled') +
              '></button>',
          )
          .join('')
        $('bins').onclick = (e) => {
          if (e.target.dataset.bin) {
            const start = min + width * Number(e.target.dataset.bin)
            zoom = [start, start + width - 1]
            redraw()
          }
        }
      },
    )
  }
  $('timeMode').onchange = redraw
  for (const id of ['from', 'to'])
    $(id).onchange = () => {
      zoom = null
      redraw()
    }
  $('reset').onclick = () => timeline()
  $('event').onclick = () => {
    dialog(
      'New timeline event',
      field('Timestamp with optional zone', 'stamp', new Date().toISOString()) +
        field('Description', 'description') +
        field('Category', 'category', 'Manual') +
        select('Basis', 'kind', ['Manual', 'Estimated', 'Inferred', 'Observed']) +
        btn('Add event', 'saveEvent', true),
    )
    $('saveEvent').onclick = async () => {
      const t = viewTime(value('stamp'))
      if (!t || !value('description')) return notice('Enter a valid ISO date and description.')
      C.events.push({
        cap,
        key: uuid(),
        stamp: value('stamp'),
        seconds: t.seconds,
        fraction: t.fraction,
        zone: t.zoned ? 'Zoned' : 'Unspecified',
        category: value('category'),
        event: value('description'),
        kind: value('kind'),
        plugin: 'Investigator',
      })
      await persist('Added timeline event', C.events.at(-1).key)
      await refresh(5)
    }
  }
  redraw()
}
