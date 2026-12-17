'use strict'
function diagram(nodes, horizontal = true, collapsed = new Set(), selected = null, branch = false) {
  const by = new Map(nodes.map((n) => [n.id, { ...n, kids: [] }]))
  const roots = []
  for (const n of by.values())
    if (by.has(n.top)) by.get(n.top).kids.push(n)
    else roots.push(n)
  const ancestors = new Set(),
    below = new Set()
  let focus = by.get(selected)
  for (let p = focus; p; p = by.get(p.top)) ancestors.add(p.id)
  const stack = (branch && focus ? [focus] : roots).slice().reverse(),
    shown = []
  let depth = 0,
    span = 0
  for (const n of stack) n.depth = 0
  while (stack.length) {
    const n = stack.pop()
    shown.push(n)
    depth = Math.max(depth, n.depth)
    if (focus && (n === focus || below.has(n.top))) below.add(n.id)
    n.closed = !branch && collapsed.has(n.id)
    if (!n.closed)
      for (let j = n.kids.length - 1; j >= 0; j--) {
        const c = n.kids[j]
        c.depth = n.depth + 1
        stack.push(c)
      }
  }
  const gap = horizontal ? 81 : 223,
    step = horizontal ? 268 : 126
  for (let j = shown.length - 1; j >= 0; j--) {
    const n = shown[j]
    n.span = n.closed ? gap : n.kids.reduce((s, c) => s + c.span, 0) || gap
  }
  for (const n of shown) {
    if (!n.depth) {
      n.start = span
      span += n.span
    }
    let a = n.start
    for (const c of n.kids) {
      c.start = a
      a += c.span
    }
    const center = n.start + (n.span - gap) / 2
    n.x = horizontal ? n.depth * step : center
    n.y = horizontal ? center : n.depth * step
  }
  const w = (horizontal ? depth * step : span - gap) + 202,
    h = (horizontal ? span - gap : depth * step) + 60
  function draw(bounds = null, tiny = false) {
    let edges = '',
      accent = '',
      cards = ''
    const inside = (n, p) =>
      !bounds ||
      (Math.min(n.x, p.x) < bounds.r &&
        Math.max(n.x, p.x) + 218 > bounds.l &&
        Math.min(n.y, p.y) < bounds.b &&
        Math.max(n.y, p.y) + 75 > bounds.t)
    for (const n of shown) {
      const p = n.depth && by.get(n.top),
        active = ancestors.has(n.id),
        child = below.has(n.id)
      if (p && inside(n, p) && (!tiny || active || child)) {
        const pts = horizontal
          ? [p.x + 202, p.y + 30, n.x, n.y + 30]
          : [p.x + 101, p.y + 60, n.x + 101, n.y]
        const [a, b, c, d] = pts
        const path = horizontal
          ? 'M' + a + ' ' + b + 'h33V' + d + 'H' + c
          : 'M' + a + ' ' + b + 'v33H' + c + 'V' + d
        if (active || child) accent += path
        else edges += path
      }
      if (!inside(n, n)) continue
      const color = n.color || '#b7a3ff'
      const label = String(n.label || 'Unavailable')
      const id = n.id
      if (tiny) {
        cards +=
          '<rect data-node="' +
          id +
          '" x="' +
          n.x +
          '" y="' +
          n.y +
          '" width="202" height="60" fill="' +
          color +
          '"/>'
        continue
      }
      const flag = n.key && annotation(n.key).flag
      cards += `<g data-node="${id}" transform="translate(${n.x} ${n.y})"><title>${esc(label + ' · ' + n.subtitle)}</title><rect width="202" height="60" rx="8" fill="${id === selected ? '#42346c' : active ? '#2d254c' : child ? '#19304c' : '#161e31'}" stroke="${flag ? '#ff758d' : active ? '#c4aeff' : child ? '#86baff' : color}" stroke-width="${active || child || flag ? 2.5 : 1.3}"/><rect x="9" y="12" width="4" height="36" rx="2" fill="${color}"/><text x="21" y="25" font-family="Arial,sans-serif" font-weight="bold" font-size="14" fill="#f3f5ff" ${label.length > 20 ? 'textLength="166" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(label.length > 30 ? label.slice(0, 29) + '…' : label)}</text><text x="21" y="45" font-family="monospace" font-size="12" fill="${color}">${esc(String(n.subtitle || '').slice(0, 24))}</text>${n.kids.length ? `<g data-toggle="1" transform="translate(${horizontal ? 202 : 101} ${horizontal ? 30 : 60})"><circle r="10" fill="#252f47" stroke="#8190b7"/><path pointer-events="none" stroke="white" stroke-width="1.7" d="M-5 0H5${n.closed ? 'M0-5V5' : ''}"/></g>` : ''}</g>`
    }
    return (
      '<path fill="none" stroke="#53658a" stroke-width="2" d="' +
      edges +
      '"/><path fill="none" stroke="#b598ff" stroke-width="3" d="' +
      accent +
      '"/>' +
      cards
    )
  }
  function svg(ratio = 1) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(1, Math.round((w + 70) * ratio))}" height="${Math.max(1, Math.round((h + 70) * ratio))}" viewBox="-35 -35 ${w + 70} ${h + 70}"><rect x="-35" y="-35" width="${w + 70}" height="${h + 70}" fill="#0b0e17"/>${draw()}</svg>`
  }
  return { by, shown, w, h, svg, draw }
}
