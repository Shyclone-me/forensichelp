'use strict'
function clockLabel(e, mode) {
  if (mode === 'Original' || e.zone === 'Unspecified') return e.stamp
  const d = new Date(e.seconds * 1000),
    frac = e.fraction ? '.' + e.fraction : ''
  if (mode === 'UTC') return d.toISOString().slice(0, 19).replace('T', ' ') + frac + ' UTC'
  const off = -d.getTimezoneOffset(),
    pad = (n) => String(Math.abs(n)).padStart(2, '0')
  return (
    new Date(d.getTime() + off * 60000).toISOString().slice(0, 19).replace('T', ' ') +
    frac +
    ' UTC' +
    (off < 0 ? '-' : '+') +
    pad(Math.trunc(off / 60)) +
    ':' +
    pad(off % 60)
  )
}
async function reportImage({ name, svg }) {
  const img = new Image()
  img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    await img.decode()
    const c = document.createElement('canvas')
    const ratio = Math.min(2, 3000 / img.width, 4000 / img.height)
    c.width = Math.max(1, Math.round(img.width * ratio))
    c.height = Math.max(1, Math.round(img.height * ratio))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise((ok) => c.toBlob(ok))
    return { name, width: c.width, height: c.height, png: new Uint8Array(await blob.arrayBuffer()) }
  } finally {
    URL.revokeObjectURL(img.src)
  }
}
// Case-wide discovery never changes the capture-local process index.
