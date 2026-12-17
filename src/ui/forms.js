'use strict'
const options = (arr, value) =>
  arr
    .map((x) => {
      const [k, v] = Array.isArray(x) ? x : [x, x]
      return (
        '<option value="' + esc(k) + '" ' + (k === value ? 'selected' : '') + '>' + esc(v) + '</option>'
      )
    })
    .join('')
const field = (label, id, v = '', type = 'text') =>
  '<label>' +
  esc(label) +
  (type === 'area'
    ? '<textarea id="' + id + '">' + esc(v) + '</textarea>'
    : '<input id="' + id + '" type="' + type + '" value="' + esc(v) + '">') +
  '</label>'
const select = (label, id, arr, v) =>
  '<label>' + esc(label) + '<select id="' + id + '">' + options(arr, v) + '</select></label>'
const btn = (label, id, primary = false) =>
  '<button id="' + id + '" class="' + (primary ? 'primary' : '') + '">' + esc(label) + '</button>'
const dl = (obj) =>
  '<dl>' +
  Object.entries(obj)
    .map(
      ([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v == null || v === '' ? 'Unavailable' : v) + '</dd>',
    )
    .join('') +
  '</dl>'
const stats = (obj) =>
  '<div class="stats">' +
  Object.entries(obj)
    .map(([k, v]) => '<div class="stat"><small>' + esc(k) + '</small><b>' + esc(v) + '</b></div>')
    .join('') +
  '</div>'
const box = (name, content) => '<section class="box"><h2>' + esc(name) + '</h2>' + content + '</section>'
// All HTML passed here comes from controlled templates. Escape evidence at the insertion point.
function dialog(title, html) {
  modal.innerHTML =
    '<div class="row heading"><h2>' +
    esc(title) +
    '</h2><span class="push"></span>' +
    btn('Close', 'close') +
    '</div><p id="alert" class="medium" role="status"></p>' +
    html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('close').onclick = () => modal.close()
}
const value = (id) => $(id).value.trim(),
  annotation = (k) => C.annotations[k] || {}
function annotate(k, changes) {
  C.annotations[k] = { ...annotation(k), ...changes }
  return persist('Updated annotation or review decision', k)
}
