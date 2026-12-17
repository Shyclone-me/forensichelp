'use strict'
const hex = (bytes) => Array.from(bytes, (x) => x.toString(16).padStart(2, '0')).join('')
const md5 = (bytes) => hex(localTools.md5(bytes))
// Incremental digests cover raw bytes, including BOMs, separators and invalid text.
async function readSource(blob, meta, parse) {
  const m = localTools.md5.create(),
    s = localTools.sha256.create()
  const reader = blob.stream().getReader()
  let decoder,
    carry = '',
    prefix = '',
    output,
    canSplit = false
  const blocks = []
  function batch(text) {
    if (!output) {
      output = ingest(text, meta)
      const lines = text.split(/\r\n?|\n/)
      prefix =
        lines.find(
          (l) => l.includes('\t') && l.split('\t').filter((k) => keys.includes(norm(k))).length >= 2,
        ) || ''
      canSplit =
        !!prefix && output.kind === 'TSV' && output.area !== 'unknown' && output.plugin !== 'pstree'
      return
    }
    const next = ingest(prefix + '\n' + text, {
      ...meta,
      os: output.os,
      version: output.version,
      plugin: output.plugin,
    })
    const shift = output.counts.total - 1
    for (const row of next.records) {
      row.row += shift
      output.records.push(row)
    }
    for (const row of next.review) {
      row.row += shift
      output.review.push(row)
    }
    for (const msg of next.warnings)
      output.warnings.push(msg.replace(/^Row (\d+)/, (_, n) => 'Row ' + (+n + shift)))
    next.counts.structure--
    next.counts.total--
    for (const k in output.counts) output.counts[k] += next.counts[k]
    output.skipped = output.counts.unparsed
  }
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    m.update(value)
    s.update(value)
    if (!parse) continue
    decoder ??= new TextDecoder(
      value[0] === 255 && value[1] === 254
        ? 'utf-16le'
        : value[0] === 254 && value[1] === 255
          ? 'utf-16be'
          : 'utf-8',
    )
    carry += decoder.decode(value, { stream: true })
    if (carry.length > 262144) {
      const end = carry.lastIndexOf('\n') + 1
      if (!end) continue
      const text = carry.slice(0, end)
      carry = carry.slice(end)
      if (
        !output &&
        !blocks.length &&
        text.split('\n', 20).some((l) => l.includes('\t')) &&
        !/^\s*[[{]/.test(text)
      ) {
        batch(text)
        if (!canSplit) {
          output = null
          blocks.push(text)
        }
      } else if (canSplit) batch(text)
      else blocks.push(text)
    }
  }
  if (parse) {
    carry += decoder?.decode() || ''
    if (canSplit) {
      if (carry) batch(carry)
    } else {
      blocks.push(carry)
      output = ingest(blocks.join(''), meta)
    }
  }
  return { ...output, md5: hex(m.digest()), sha256: hex(s.digest()), size: blob.size }
}
