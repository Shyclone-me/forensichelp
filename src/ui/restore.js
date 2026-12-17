'use strict'
async function restore(file) {
  const { schema, data: c } = await unpack(file)
  const valid = (x) => typeof x === 'string' && /^[a-f0-9-]{36}$/.test(x)
  if (
    !['SHY-1', 'SHY-2'].includes(schema) ||
    !c.captures?.length ||
    !Array.isArray(c.files) ||
    !Array.isArray(c.iocs) ||
    !Array.isArray(c.rules) ||
    !Array.isArray(c.events) ||
    !c.annotations ||
    typeof c.annotations !== 'object' ||
    !c.captures.every((x) => valid(x.id)) ||
    new Set(c.captures.map((x) => x.id)).size !== c.captures.length ||
    new Set(c.files.map((x) => x.id)).size !== c.files.length
  )
    throw Error('Invalid backup structure')
  for (const item of Object.values(c.annotations))
    if (
      !item ||
      typeof item !== 'object' ||
      Object.values(item).some((v) => !['boolean', 'string', 'number'].includes(typeof v))
    )
      throw Error('Invalid annotation')
  for (const event of c.events) {
    if (
      !event ||
      typeof event.stamp !== 'string' ||
      typeof event.event !== 'string' ||
      !viewTime(event.stamp) ||
      !valid(event.key) ||
      !c.captures.some((x) => x.id === event.cap)
    )
      throw Error('Invalid manual event')
    const t = viewTime(event.stamp)
    Object.assign(event, {
      fraction: t.fraction,
      seconds: t.seconds,
      source: null,
      identity: null,
      plugin: 'Investigator',
    })
  }
  const files = []
  for (const f of c.files) {
    if (!f.meta || typeof f.meta !== 'object' || Object.values(f.meta).some((v) => typeof v !== 'string'))
      throw Error('Invalid import metadata')
    if (!valid(f.id) || !c.captures.some((x) => x.id === f.cap)) throw Error('Invalid evidence identity')
    const blob =
      schema === 'SHY-1' ? new Blob([Uint8Array.from(atob(f.base64), (v) => v.charCodeAt(0))]) : f.blob
    files.push(await stageSource({ id: f.id, cap: f.cap, label: String(f.label), blob }, f.meta, f))
  }
  c.audit = Array.isArray(c.audit) ? c.audit : []
  if (c.audit.some((a) => !a || typeof a.action !== 'string')) throw Error('Malformed audit log')
  for (const x of c.captures) x.machine = String(x.machine || 'Unassigned')
  c.storageVersion = 2
  c.fixture = !!c.fixture
  for (const r of presets) if (!c.rules.some((x) => x.id === r.id)) c.rules.push(structuredClone(r))
  for (const r of c.rules)
    if (
      !['name', 'terms', 'id', 'severity', 'confidence', 'contains'].every((k) => typeof r[k] === 'string')
    )
      throw Error('Invalid rule')
  for (const x of c.iocs)
    if (typeof x.value !== 'string' || typeof x.type !== 'string') throw Error('Invalid indicator')
  for (const e of c.events)
    if (typeof e.stamp !== 'string' || !viewTime(e.stamp) || typeof e.seconds !== 'number')
      throw Error('Invalid event')
  c.files = files
  c.id = uuid()
  c.name = String(c.name) + ' (restored)'
  for (const item of c.captures)
    await job('derive', [
      files.filter((f) => f.cap === item.id).map(({ id, label, records }) => ({ id, label, records })),
      c.rules,
      c.events.filter((x) => x.cap === item.id),
    ])
  await commitCase(c, 'Restored verified archive', c.id, c.captures[0].id, true)
  await load(c.id)
  notice('Restored as a separate case. Evidence digests verified.')
}
