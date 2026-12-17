// Use the same processing pipeline and dependency order as the browser.
const fs = require('node:fs')
const vm = require('node:vm')
const files = [...require('../scripts.json').worker, 'src/graph/nodes.js', 'src/graph/layout.js',
  'src/review/clock.js', 'samples.js']
const scripts = files.map(file => fs.readFileSync(file, 'utf8')).join('\n;\n')
const bindings = 'let onmessage; const annotation = () => ({}), esc = String;'
const api = 'derive, ingest, viewOrder, viewTime, catalog, md5, samples, presets, diagram, nodeSet, clockLabel'
module.exports = vm.runInThisContext('(() => {' + bindings + scripts + '\nreturn {' + api + '}})()')
