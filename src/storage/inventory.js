'use strict'
// Metadata never carries originals, row arrays or attached artifacts.
function inventoryItem(f) {
  const {
    id,
    cap,
    label,
    plugin,
    area,
    sourceMode,
    kind,
    os,
    version,
    md5,
    sha256,
    verified,
    counts,
    rowUnit,
    meta,
  } = f
  return {
    id,
    cap,
    label,
    plugin,
    area,
    sourceMode,
    kind,
    os,
    version,
    md5,
    sha256,
    verified,
    counts,
    rowUnit,
    meta,
    size: f.size ?? f.bytes?.length,
    recordCount: f.records?.length ?? f.recordCount,
    warningCount: f.warnings?.length ?? f.warningCount,
    skipped: f.skipped,
  }
}
function noteAction(c, action, ref = '', scope = cap) {
  c.audit ??= []
  c.audit.push({
    when: new Date().toISOString(),
    analyst: c.investigator || 'Unassigned',
    action,
    reference: ref,
    capture: scope || '',
    machine: c.captures.find((x) => x.id === scope)?.machine || '',
  })
}
