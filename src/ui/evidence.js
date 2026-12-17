'use strict'
function evidence(f) {
  const legacy = Object.fromEntries(
    Object.entries(C.annotations).filter(([k]) => k.startsWith(f.id + '.legacy.')),
  )
  dialog(
    f.label,
    dl({
      Source: f.plugin,
      Recognition: f.sourceMode,
      'Accounting unit': f.rowUnit,
      'Total including syntax': f.counts.total,
      'Recognized syntax': f.counts.structure,
      'Parsed data': f.counts.parsed,
      'Partial data': f.counts.partial,
      'Unparsed data': f.counts.unparsed,
      Records: f.recordCount,
      Skipped: f.skipped,
      Warnings: f.warnings.length,
      'Extra fields': f.extra.join(', '),
      'Imported MD5': f.md5,
      'Imported SHA-256': f.sha256,
      Verification: f.verified,
    }) +
      '<div class="row">' +
      btn('Review rows', 'reviewRows') +
      btn('Verify stored bytes', 'verify') +
      btn('Download original', 'original') +
      btn('Delete evidence', 'delete') +
      '</div><pre>' +
      esc(f.warnings.slice(0, 500).join('\n') || 'No warnings') +
      '</pre><details id="preview"><summary>Original text · first 512 KiB</summary><pre id="previewBody"></pre></details><details><summary>Correct source or reparse</summary>' +
      metadata(f) +
      btn('Reparse original', 'reparse') +
      '</details>' +
      (Object.keys(legacy).length
        ? '<h3>Unmatched historical entries</h3><pre>' + esc(JSON.stringify(legacy, null, 2)) + '</pre>'
        : '') +
      markForm(f.id),
  )
  markBind(f.id)
  $('preview').ontoggle = async (e) => {
    if (!e.target.open) return
    const el = $('previewBody'),
      b = await original(f),
      bytes = new Uint8Array(await b.slice(0, 524288).arrayBuffer())
    el.textContent = new TextDecoder(
      bytes[0] === 255 && bytes[1] === 254
        ? 'utf-16le'
        : bytes[0] === 254 && bytes[1] === 255
          ? 'utf-16be'
          : 'utf-8',
    ).decode(bytes)
  }
  $('reviewRows').onclick = () => rowReview(f)
  $('verify').onclick = async () => {
    let status = 'Match'
    try {
      await verifyFile(f)
    } catch {
      status = 'Mismatch'
    }
    f.verified = status + ' · ' + new Date().toISOString()
    await persist('Verified bytes · ' + status, f.id)
    evidence(f)
  }
  $('original').onclick = async () =>
    save((await verifiedExport([f], 'Downloaded original')).get(f.sha256), 'SHY-original.bin')
  $('delete').onclick = async () => {
    if (confirm('Delete this evidence and its associated annotations?')) {
      C.files = C.files.filter((x) => x !== f)
      for (const k of Object.keys(C.annotations)) if (k.startsWith(f.id)) delete C.annotations[k]
      await persist('Deleted evidence', f.id)
      await refresh(12)
    }
  }
  $('reparse').onclick = async () => {
    const meta = metaValues(),
      result = await job('parse', { blob: await verifyFile(f), meta })
    if (result.sha256 !== f.sha256) return notice('Hash mismatch. Reparse stopped.')
    if (
      Object.keys(C.annotations).some((k) => k.startsWith(f.id + '.')) &&
      !confirm('Reparse may change row identities. Clear annotations for these rows?')
    )
      return
    for (const k of Object.keys(C.annotations)) if (k.startsWith(f.id + '.')) delete C.annotations[k]
    Object.assign(f, result, { meta, iocs: null, dirty: true })
    await persist('Reparsed original · ' + result.plugin, f.id)
    await refresh(12)
    evidence(f)
  }
}
