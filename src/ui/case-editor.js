'use strict'
function manage() {
  const info = [
    'name',
    'investigator',
    'description',
    'objectives',
    'method',
    'checklist',
    'manual',
    'conclusions',
  ]
  const labels = [
    'Case name',
    'Investigator',
    'Description',
    'Objectives',
    'Methodology',
    'Investigation checklist',
    'Manual findings and notes',
    'Conclusions',
  ]
  dialog(
    'Manage case',
    info.map((k, i) => field(labels[i], 'c' + k, C[k], i > 1 ? 'area' : 'text')).join('') +
      box(
        'Current capture',
        field('Machine identifier', 'machine', capture().machine) +
          field('Identifier', 'capName', capture().name) +
          field('Memory image MD5 · manually recorded', 'imageMd5', capture().md5) +
          field('Memory image SHA-256 · manually recorded', 'imageSha', capture().sha256),
      ) +
      '<div class="row">' +
      btn('Save', 'commit', true) +
      btn(C.archived ? 'Unarchive case' : 'Archive case', 'archive') +
      btn('Backup case', 'backup') +
      btn('Delete case', 'remove') +
      '</div>',
  )
  $('commit').onclick = async () => {
    const scope = cap,
      current = C
    if (
      !value('cname') ||
      !value('capName') ||
      !value('machine') ||
      C.captures.some((x) => x.id !== cap && x.name === value('capName'))
    )
      return notice('Enter a case name and unique capture name.')
    if (!/^(?:[a-f\d]{32})?$/i.test(value('imageMd5')) || !/^(?:[a-f\d]{64})?$/i.test(value('imageSha')))
      return notice('Check hash length and hexadecimal digits.')
    for (const k of info) C[k] = value('c' + k)
    Object.assign(capture(), {
      machine: value('machine'),
      name: value('capName'),
      md5: value('imageMd5'),
      sha256: value('imageSha'),
    })
    await persist('Edited case or capture details', cap)
    if (scope !== cap || current !== C) return
    await menus()
    if (scope === cap && current === C) go(page)
  }
  $('archive').onclick = async () => {
    C.archived = !C.archived
    await persist(C.archived ? 'Archived case' : 'Reopened case', C.id)
    await menus()
    go(0)
  }
  $('backup').onclick = backup
  $('remove').onclick = async () => {
    if (!confirm('Delete ' + C.name + ' and all its captures, notes and evidence from this browser?'))
      return
    await removeStores(C)
    const ids = await tx('readonly', (s) => s.getAllKeys())
    if (!ids.length) {
      const c = fresh('My investigation')
      await commitCase(c, 'Created case', c.id, c.captures[0].id, true)
      ids.push(c.id)
    }
    await load(ids[0])
  }
}
$('manage').onclick = manage
