'use strict'
const pages = [
  'Dashboard',
  'Process Tree',
  'Cross-View Analysis',
  'Process Inspector',
  'Network Analysis',
  'Timeline',
  'Command History',
  'Memory Analysis',
  'Kernel Analysis',
  'File Artifacts',
  'IOC Manager',
  'Detection Rules',
  'Evidence Management',
  'Reports',
  'Settings',
]
const icons = [
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'M9 2h6v5H9zM12 7v5H5v4m7-4h7v4M2 16h6v5H2zM16 16h6v5h-6z',
  'M3 7h17l-4-4M21 17H4l4 4',
  'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
  'M4 5h5v5H4zM16 15h5v5h-5zM5 16h4v4H5zM9 9l7 7M8 16l8-9M16 4h4v4h-4z',
  'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
  'M3 4h18v16H3zM7 9l3 3-3 3M13 15h4',
  'M2 6h20v12H2zM6 10v4m4-4v4m4-4v4m4-4v4',
  'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  'M2 5h8l2 3h10v12H2z',
  'M3 3h9l10 10-9 9L3 12zM7 7h1v1H7z',
  'M12 2 3 6v6q1 7 9 10 8-3 9-10V6z M8 12l3 3 5-6',
  'M3 6h18v14H3zM8 6V3h8v3M3 12h18M10 12v2h4v-2',
  'M5 2h10l4 4v16H5z M9 10h6m-6 4h6m-6 4h4',
  'M3 6h18M3 12h18M3 18h18M7 4v4m9 2v4m-6 2v4',
]
document.querySelector('nav').innerHTML = pages
  .map(
    (v, i) =>
      (({ 0: 'Workspace', 1: 'Investigation', 10: 'Review', 12: 'Case tools' })[i]
        ? '<small>' + { 0: 'Workspace', 1: 'Investigation', 10: 'Review', 12: 'Case tools' }[i] + '</small>'
        : '') +
      '<button data-page="' +
      i +
      '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      icons[i] +
      '"/></svg>' +
      v +
      '</button>',
  )
  .join('')
if (innerWidth <= 920) document.body.classList.add('fold')
matchMedia('(max-width:920px)').addEventListener('change', (e) =>
  document.body.classList.toggle('fold', e.matches),
)
let db,
  C,
  D,
  cap,
  page = 0,
  graphObserver,
  token = 0,
  flash,
  serial = 0,
  focusId = null,
  showThreads = false,
  cache = new Map()
