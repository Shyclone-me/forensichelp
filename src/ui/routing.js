'use strict'
function go(i) {
  if (!D || i < 0 || i >= pages.length) return
  if (modal.open) modal.close()
  page = i
  graphObserver?.disconnect()
  document.querySelectorAll('nav button').forEach((e, j) => e.classList.toggle('active', i === j))
  document.querySelector('h1').textContent = pages[i] + (C.fixture ? ' · Fixture' : '')
  document.querySelector('main').scrollTop = 0
  view.innerHTML = ''
  const area = { 4: 'network', 6: 'commands', 7: 'memory', 8: 'kernel', 9: 'files' }[i]
  if (area) areaPage(area)
  else
    [
      dashboard,
      processView,
      processView,
      processView,
      null,
      timeline,
      null,
      null,
      null,
      null,
      indicators,
      rulePage,
      inventory,
      reports,
      settings,
    ][i]()
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-page]')
  if (link) {
    if (innerWidth <= 920) document.body.classList.add('fold')
    go(+link.dataset.page)
  }
  if (e.target.dataset.inspect) inspect(+e.target.dataset.inspect)
})
document.addEventListener('keydown', (e) => {
  if (!D || modal.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  if (e.key === '/') {
    e.preventDefault()
    ;($('query') || $('find'))?.focus()
  }
  if (e.altKey && ['1', '2', '3'].includes(e.key)) go(+e.key - 1)
  if (e.altKey && e.key === 'i') importer()
})
