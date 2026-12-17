'use strict'
function areaPage(area) {
  const rows = D.all.filter((r) => r.area === area)
  const graph = ['kernel', 'network'].includes(area)
  const info = {
    commands:
      'Commands, environment entries and privileges are inert evidence. Inspect original rows for context.',
    network:
      'Address scope describes routing context. A port or destination alone cannot establish malicious activity.',
    memory:
      'Writable executable memory can be legitimate in JIT runtimes. Malfind observations require corroboration. Bars show relative region sizes on a log scale.',
    kernel:
      'Compare list and scan observations by module name. Unload timing, missing symbols and aliases can explain differences.',
    files:
      'Filter by type or sort by PID to group related artifacts. Record extracted artifact hashes independently of input hashes.',
  }
  view.innerHTML =
    '<p>' +
    info[area] +
    '</p>' +
    (graph && rows.length
      ? '<details id="diagram"><summary>Relationship graph and exports</summary><div id="graph"></div></details>'
      : '') +
    (area === 'memory' ? '<div class="regions" id="regions"></div><p>First 100 matching regions</p>' : '') +
    '<div id="grid"></div>'
  if ($('diagram'))
    $('diagram').ontoggle = (e) => {
      if (e.target.open) graphUI($('graph'), nodeSet(D, area))
    }
  const columns = {
    Plugin: 'plugin',
    PID: 'pid',
    Process: 'name',
    ...modules[area],
    ...(area === 'network' && rows.some((r) => r.iface)
      ? {
          Interface: 'iface',
          Namespace: 'namespace',
          MAC: 'mac',
          Prefix: 'prefix',
          MTU: 'mtu',
          Qdisc: 'qdisc',
          Queue: 'queue',
          Flags: 'flags',
          Promiscuous: 'promiscuous',
        }
      : {}),
    Source: 'label',
    Row: 'row',
    Correlation: (r) => r.uncertain || (r.identity != null ? 'Linked' : 'Unavailable'),
  }
  grid(
    rows,
    columns,
    (r) => showRecord(r.key),
    [
      'Plugin',
      ...({ files: ['Type'], network: ['State', 'Scope'], memory: ['Permissions'], kernel: ['Visibility'] }[
        area
      ] || []),
    ],
    area,
    $('grid'),
    (filtered) => {
      if (area !== 'memory') return
      const list = filtered.slice(0, 100),
        sizes = list.map((r) => Math.log2(1 + Math.max(0, Number(r.size) || 0))),
        max = Math.max(1, ...sizes)
      $('regions').innerHTML = list
        .map(
          (r, i) =>
            '<button data-region="' +
            i +
            '" class="' +
            (/wx|execute.*write/i.test(r.perms) ? 'bad' : '') +
            '" style="width:' +
            (30 + (69 * sizes[i]) / max) +
            '%">' +
            esc([r.name, r.start, r.end, r.perms].join('  ')) +
            '</button>',
        )
        .join('')
      $('regions').onclick = (e) => {
        if (e.target.dataset.region) showRecord(list[e.target.dataset.region].key)
      }
    },
  )
}
