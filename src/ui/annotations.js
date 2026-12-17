'use strict'
function markForm(k) {
  const a = annotation(k)
  return (
    '<h3>Investigator assessment</h3><div class="row"><label><input type="checkbox" id="bookmark" ' +
    (a.bookmark ? 'checked' : '') +
    '> Bookmark</label><label><input type="checkbox" id="flag" ' +
    (a.flag ? 'checked' : '') +
    '> Flag for review</label></div>' +
    field('Tags', 'tags', a.tags) +
    field('Notes', 'notes', a.notes, 'area') +
    btn('Save changes', 'write', true)
  )
}
function markBind(k, more = () => ({})) {
  $('write').onclick = async () => {
    if ($('hash') && value('hash') && !/^(?:[a-f0-9]{32}|[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value('hash')))
      return notice('Enter MD5, SHA-1 or SHA-256 in hexadecimal.')
    await annotate(k, {
      bookmark: $('bookmark').checked,
      flag: $('flag').checked,
      tags: value('tags'),
      notes: value('notes'),
      ...more(),
    })
    go(page)
    notice('Saved locally')
  }
}
