'use strict'
function notice(message) {
  if (modal.open) {
    let el = $('alert')
    if (el) {
      el.textContent = message
      el.scrollIntoView({ block: 'nearest' })
      return
    }
  }
  clearTimeout(flash)
  $('toast').textContent = message
  $('toast').hidden = false
  flash = setTimeout(() => ($('toast').hidden = true), 5200)
}
window.onunhandledrejection = (e) => notice('Operation failed. ' + e.reason)
