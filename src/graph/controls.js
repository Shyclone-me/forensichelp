'use strict'
function graphUI(el, nodes, focus = null) {
  if (!nodes.length) {
    el.innerHTML = ''
    return
  }
  el.innerHTML = `<div class="row bar"><input type="search" placeholder="Name, PID or PPID" id="find"><button id="cycle">Next</button><span id="hits"></span><button id="orient">Horizontal</button><button id="openAll">Expand all</button><button id="shut">Collapse all</button><button id="center">Focus</button><button id="inspectNode">Inspect</button><button id="flagNode">Flag</button><span class="push"></span><label><input type="checkbox" id="branch"> Branch only</label><button id="svg">SVG</button><button id="png">PNG</button></div>
 <div class="stage"><svg id="canvas"><g id="world"></g></svg><canvas id="map" width="290" height="168" title="Click to navigate"></canvas><div class="row controls"><button id="out">−</button><span id="scale"></span><button id="in">+</button><button id="fit">Fit</button></div></div><p id="selection"></p>`
  let horizontal = true,
    selected = focus,
    model,
    scale = 1,
    x = 0,
    y = 0,
    drag,
    ms,
    mx,
    my,
    idx = 0
  const folded = new Set(),
    canvas = $('canvas'),
    map = $('map'),
    world = $('world')
  const rect = () => canvas.getBoundingClientRect()
  function render() {
    const { width: w, height: h } = rect()
    world.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
    world.innerHTML = model.draw(
      { l: -x / scale, t: -y / scale, r: (w - x) / scale, b: (h - y) / scale },
      model.shown.length > 1500 && scale < 0.15,
    )
    $('scale').textContent = Number((scale * 100).toPrecision(3)) + '%'
    const ctx = map.getContext('2d')
    ms = Math.min(275 / model.w, 153 / model.h)
    mx = (290 - ms * model.w) / 2
    my = (168 - ms * model.h) / 2
    ctx.clearRect(0, 0, 290, 168)
    for (const n of model.shown) {
      ctx.fillStyle = n.id === selected ? 'white' : n.color || '#9278ff'
      ctx.fillRect(mx + n.x * ms, my + n.y * ms, Math.max(1, 202 * ms), Math.max(1, 60 * ms))
    }
    ctx.strokeStyle = '#c2a6ff'
    ctx.lineWidth = 2
    ctx.strokeRect(mx - (x * ms) / scale, my - (y * ms) / scale, (w * ms) / scale, (h * ms) / scale)
    const n = model.by.get(selected)
    $('selection').textContent = n
      ? [
          n.label,
          n.subtitle,
          n.kids.length + ' direct children',
          n.process != null ? D.processes[n.process].status : '',
        ].join(' · ')
      : 'Click to highlight ancestors and descendants. Double-click to inspect. Use the minimap to navigate.'
    if (n?.process != null) {
      const p = D.processes[n.process]
      $('selection').textContent +=
        ' · PPID ' +
        (p.ppid ?? 'unknown') +
        ' · ' +
        p.observations
          .map(
            (r) =>
              r.plugin +
              ' #' +
              r.row +
              (r.offset ? ' ' + r.offset + ' (' + (r.offsetType || '?') + ')' : ''),
          )
          .join(' · ')
    }
    for (const k of ['branch', 'inspectNode', 'flagNode', 'center']) $(k).disabled = !n
    $('flagNode').disabled = !n?.key
    $('inspectNode').disabled = n?.process == null && !n?.record
    $('flagNode').textContent = n?.key && annotation(n.key).flag ? 'Unflag' : 'Flag'
  }
  function fit() {
    const { width: w, height: h } = rect()
    scale = Math.min(1.2, Math.max(w - 55, 40) / model.w, Math.max(h - 100, 40) / model.h)
    x = (w - model.w * scale) / 2
    y = (h - model.h * scale) / 2 - 14
    render()
  }
  function update(reset = false) {
    model = diagram(nodes, horizontal, folded, selected)
    if (reset) fit()
    else render()
  }
  function center(id) {
    selected = id
    for (let p = model.by.get(id); p; p = model.by.get(p.top)) folded.delete(p.top)
    update()
    const n = model.by.get(id)
    scale = 1
    x = rect().width / 2 - n.x - 101
    y = rect().height / 2 - n.y - 30
    render()
  }
  function zoom(f, a = rect().width / 2, b = rect().height / 2) {
    const z = Math.max(0.0000001, Math.min(5, scale * f))
    x = a - ((a - x) * z) / scale
    y = b - ((b - y) * z) / scale
    scale = z
    render()
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - rect().left, e.clientY - rect().top)
  }
  canvas.onpointerdown = (e) => {
    drag = {
      x,
      y,
      a: e.clientX,
      b: e.clientY,
      id: e.target.closest('[data-node]')?.dataset.node,
      toggle: e.target.closest('[data-toggle]'),
    }
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag) {
      x = drag.x + e.clientX - drag.a
      y = drag.y + e.clientY - drag.b
      world.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
    }
  }
  canvas.onpointercancel = () => {
    drag = null
    render()
  }
  let last = 0
  canvas.onpointerup = (e) => {
    if (!drag) return
    const d = drag
    drag = null
    if (d.id == null || Math.hypot(x - d.x, y - d.y) > 4) return render()
    const id = +d.id
    if (d.toggle) {
      if (folded.has(id)) folded.delete(id)
      else folded.add(id)
      selected = id
      update(true)
    } else {
      const again = selected === id && performance.now() - last < 420
      last = performance.now()
      selected = id
      update()
      if (again) $('inspectNode').click()
    }
  }
  map.onclick = (e) => {
    x = rect().width / 2 - (((e.offsetX * 290) / map.clientWidth - mx) * scale) / ms
    y = rect().height / 2 - (((e.offsetY * 168) / map.clientHeight - my) * scale) / ms
    render()
  }
  $('fit').onclick = fit
  $('out').onclick = () => zoom(0.8)
  $('in').onclick = () => zoom(1.25)
  $('orient').onclick = () => {
    horizontal = !horizontal
    $('orient').textContent = horizontal ? 'Horizontal' : 'Vertical'
    update(true)
  }
  $('shut').onclick = () => {
    selected = null
    $('branch').checked = false
    nodes.forEach((n) => folded.add(n.id))
    update(true)
  }
  $('openAll').onclick = () => {
    folded.clear()
    update(true)
  }
  $('center').onclick = () => center(selected)
  $('inspectNode').onclick = () => {
    const n = model.by.get(selected)
    if (n.process != null) inspect(n.process)
    else showRecord(n.record)
  }
  $('flagNode').onclick = () => {
    const key = model.by.get(selected).key
    annotate(key, { flag: !annotation(key).flag })
    render()
  }
  function find(next) {
    const q = $('find').value.trim().toLowerCase()
    const hits = nodes.filter((n) =>
      [n.label, n.subtitle, n.process != null ? D.processes[n.process].ppid : '']
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
    idx = next ? (idx + 1) % hits.length : 0
    $('hits').textContent = q && hits.length ? idx + 1 + ' / ' + hits.length : q ? '0 matches' : ''
    if (q && hits.length) center(hits[idx].id)
  }
  $('find').oninput = () => find(false)
  $('cycle').onclick = () => find(true)
  $('find').onkeydown = (e) => {
    if (e.key === 'Enter') find(true)
  }
  for (const ext of ['svg', 'png'])
    $(ext).onclick = async () => {
      await verifiedExport(inputs(), 'Diagram export · ' + ext)
      const sub = $('branch').checked && selected != null
      const m = sub ? diagram(nodes, horizontal, new Set(), selected, true) : model
      const name = sub ? 'SHY-branch' : 'SHY-diagram'
      if (ext === 'svg') return save(m.svg(), name + '.svg', 'image/svg+xml')
      const ratio = Math.min(
        2,
        12000 / (m.w + 70),
        12000 / (m.h + 70),
        Math.sqrt(42000000 / ((m.w + 70) * (m.h + 70))),
      )
      const img = new Image()
      img.src = URL.createObjectURL(new Blob([m.svg(ratio)], { type: 'image/svg+xml' }))
      try {
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        c.getContext('2d').drawImage(img, 0, 0)
        c.toBlob((b) => (b ? save(b, name + '.png') : notice('PNG unavailable. Try SVG.')))
      } catch {
        notice('Unable to render PNG. Try SVG.')
      } finally {
        URL.revokeObjectURL(img.src)
      }
    }
  update(true)
  if (focus != null && model.by.has(focus)) center(focus)
  graphObserver?.disconnect()
  graphObserver = new ResizeObserver(() => {
    if (canvas.isConnected && rect().width) render()
  })
  graphObserver.observe(canvas)
}
