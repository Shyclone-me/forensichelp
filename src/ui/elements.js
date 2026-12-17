'use strict'
const $ = (id) => document.getElementById(id),
  view = $('view'),
  modal = $('modal')
const esc = (v) =>
  String(v ?? '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '�')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const uuid = () => crypto.randomUUID()
