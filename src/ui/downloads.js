'use strict'
function save(v, name, type = 'application/octet-stream') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(v instanceof Blob ? v : new Blob([v], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function csv(rows) {
  const q = (x) => {
    let s = String(x ?? '')
    if (/^[\s\0-\x1f]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s
    return '"' + s.replaceAll('"', '""') + '"'
  }
  return rows.map((row) => row.map(q).join(',')).join('\r\n')
}
