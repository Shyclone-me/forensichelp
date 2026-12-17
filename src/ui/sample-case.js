'use strict'
async function sample(os) {
  const c = fresh(os + ' · synthetic lab')
  c.fixture = true
  c.captures[0].machine = os + ' fixture'
  for (const [plugin, text] of Object.entries(samples[os])) {
    const bytes = new TextEncoder().encode(text),
      meta = { os, plugin, version: '3' }
    const f = await stageSource({ id: uuid(), label: plugin + '.tsv', cap: c.captures[0].id, bytes }, meta)
    c.files.push(f)
  }
  await commitCase(c, 'Created synthetic fixture', c.id, c.captures[0].id, true)
  await load(c.id)
}
start().catch((e) => {
  view.textContent =
    'Local storage or worker unavailable. Allow browser storage and check that you opened the portable file or the hosted application. ' + e
})
