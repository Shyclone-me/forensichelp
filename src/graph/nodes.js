'use strict'
const shades = {
  Multiple: '#69e2b9',
  'Scan-only': '#ff899e',
  'List-only': '#82baff',
  Inconsistent: '#ffad6c',
  Ambiguous: '#ffbe82',
  Terminated: '#abb3c6',
  'Tree-only': '#bb9dff',
}
function nodeSet(data, area = 'process', threads = false) {
  if (area === 'process') {
    const keep = data.processes.filter((p) => threads || !p.thread)
    const ids = new Set(keep.map((p) => p.id))
    return keep.map((p) => ({
      id: p.id,
      key: p.key,
      top: ids.has(p.parent) ? p.parent : null,
      label: p.name,
      subtitle: 'PID ' + p.pid + (p.thread ? ' · TID ' + p.tid : ''),
      color: p.thread ? '#94a2be' : shades[p.status],
      process: p.id,
    }))
  }
  const items = [],
    groups = new Map()
  for (const r of data.all.filter((x) => x.area === area)) {
    const net = area === 'network',
      title = r.iface
        ? r.iface + ' · NS ' + (r.namespace || '?')
        : net
          ? r.identity != null
            ? data.processes[r.identity].name + ' · ' + r.pid
            : 'Unresolved owner'
          : r.visibility
    const key = r.iface ? title : net ? r.identity : title
    if (!groups.has(key)) {
      groups.set(key, items.length)
      items.push({
        id: items.length,
        top: null,
        label: title,
        subtitle: r.iface ? 'Network interface' : net ? 'Socket owner' : 'Kernel evidence',
        process: net ? r.identity : null,
      })
    }
    const id = items.length
    items.push({
      id,
      top: groups.get(key),
      label: r.iface
        ? r.local || r.mac
        : net
          ? (r.local || '*') + ' : ' + (r.localPort || '—')
          : r.module || r.plugin,
      subtitle: r.iface ? r.state : net ? [r.protocol, r.state].join(' ') : r.start,
      key: r.key,
      record: r.key,
      color: '#75b8ff',
    })
    if (net && r.remote)
      items.push({
        id: id + 1,
        top: id,
        label: r.remote,
        subtitle: 'Port ' + (r.remotePort || '—'),
        key: r.key,
        record: r.key,
        color: '#76d9bc',
      })
  }
  return items
}
