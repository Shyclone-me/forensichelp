// Simulate a project URL entirely from the local checkout. Serve only manifest assets.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {client,worker}=require('../scripts.json')
const assets=new Set(['index.html','style.css','worker.js',...client,...worker])
const base='https://test.invalid/forensichelp/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try {
  const context=await browser.newContext({offline:true,serviceWorkers:'block'})
  const seen=new Set(), errors=[]
  await context.route('**/*',route=>{
   const url=route.request().url()
   if(url.startsWith('blob:'))return route.continue()
   const name=url.slice(base.length)||'index.html'
   if(!url.startsWith(base)||!assets.has(name)||route.request().method()!=='GET'){
    errors.push(url)
    return route.abort()
   }
   seen.add(name)
   const type=name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html'
   return route.fulfill({body:fs.readFileSync(name),contentType:type+'; charset=utf-8'})
  })
  const p=await context.newPage()
  p.setDefaultTimeout(8000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await p.goto(base)
  await p.click('#win')
  await p.waitForFunction(()=>D?.processes.length===4)
  await p.click('[data-page="1"]')
  await p.waitForSelector('[data-node]')
  assert.equal(await p.locator('[data-node]').count(),4)
  await p.reload()
  await p.waitForFunction(()=>D?.processes.length===4)
  await p.click('[data-page="14"]')
  assert.equal(await p.evaluate(()=>catalog.every(c=>Boolean(guide[c.plugin]))),true)
  assert.deepEqual(errors,[])
  assert.deepEqual([...assets].filter(name=>!seen.has(name)),[])
  console.log('PASS',seen.size,'local resources, subpath worker loading, tree, persistence and plugin guide')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
