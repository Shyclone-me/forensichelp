// Build with Node core only. No filesystem scanning or case data in the outputs.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {client, worker} = require('./scripts.json')
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n?/g,'\n')
const digest = text => createHash('sha256').update(text)
const write = (file, text) => {
  if (process.argv.includes('--check')) {
    if (read(file) !== text) throw Error('Out of date: '+file)
  } else fs.writeFileSync(path.join(__dirname,file),text)
}
for(const files of [client, worker]){
  if(new Set(files).size !== files.length) throw Error('Duplicate script')
  for(const name of files) {
    if(!/^[a-z0-9/-]+\.js$/.test(name)) throw Error('Unexpected asset name')
    if(/<\/script/i.test(read(name))) throw Error('Unexpected HTML in '+name)
  }
}
const shell = read('shell.html')
const slot = '<!-- application scripts -->'
if(shell.split(slot).length !== 2) throw Error('Check script slot')
const tags = client.map(name => '<script src="'+name+'"></script>').join('\n    ')
write('worker.js', "'use strict'\nimportScripts(\n"+worker.map(x=>"  '"+x+"',").join('\n')+'\n)\n')
write('index.html',shell.replace(slot,()=>tags))

// The offline worker inherits the page CSP. Only reviewed scripts enter its Blob.
const workerCode = worker.map(read).join('\n;\n')
const source = 'const workerSource = URL.createObjectURL(new Blob(['+
  JSON.stringify(workerCode)+"], {type:'text/javascript'}))"
const code = client.map(file => file==='src/ui/worker-url.js'?source:read(file)).join('\n;\n')
const notices = ['vendor/noble-LICENSE','vendor/fflate-LICENSE'].map(read).join('\n')
const standalone = shell
  .replace(slot,()=>'<script>'+code+'</script>')
  .replace('<link rel="stylesheet" href="style.css" />',()=>'<style>'+read('style.css')+'</style>')
  .replace("worker-src 'self'",'worker-src blob:')
  .replace("script-src 'self'",()=> "script-src 'sha256-"+digest(code).digest('base64')+"'")
  .replace("style-src 'self' 'unsafe-inline'", "style-src 'unsafe-inline'")
  .replace('</body>',()=> '<!-- Bundled library notices\n'+notices+'-->\n</body>')
if (/<script src=|<link rel="stylesheet"|importScripts\(/.test(standalone))
  throw Error('External dependencies found')
write('portable.html',standalone)
write('portable.sha256',digest(standalone).digest('hex')+'  portable.html\n')
