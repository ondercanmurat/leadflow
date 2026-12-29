'use strict'
// Build a self-contained, disposable version of the booking demo.
// Only the storage and transport differ from the local server.
const fs = require('node:fs')
const path = require('node:path')
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8')
function splice(source,from,to,code){
  const i=source.indexOf(from),j=source.indexOf(to,i)
  if(i<0||j<=i)throw Error('Missing build marker: '+from)
  return source.slice(0,i)+code+'\n'+source.slice(j)
}
const logic=read('intelligence.js').split('module.exports')[0]
  .replace('Buffer.byteLength(character)','new TextEncoder().encode(character).length')
let engine=read('engine.js').split('module.exports')[0]
engine=splice(engine,'const { randomUUID','const services=', 'const randomUUID=()=>crypto.randomUUID()')
engine=splice(engine,'const db=new DatabaseSync','function action(cmd', 'let memory=JSON.stringify(seed(clock()))')
  .replaceAll('load.get().data','memory')
  .replace('if(saved!==memory)save.run(saved)','memory=saved')
  .replace("db.exec('BEGIN IMMEDIATE')",'')
  .replace("db.exec('COMMIT')",'')
  .replace("db.exec('ROLLBACK');",'')
  .replace('close:()=>db.close()','close:()=>{}')
const app=splice(read('app.js'),'async function api(','function selectDate', "async function api(cmd='state',data={}){db=sandbox.action(cmd,data);return db}")
  .replace('href="/calendar/$'+'{lead.id}.ics" download','href="data:text/calendar;charset=utf-8,$'+'{encodeURIComponent(sandbox.calendar(lead.id))}" download="Alder-Row.ics"')
  .replace('Start the local server and reload.', 'Reload this demo in a modern browser.')
const script="const sandbox=(()=>{\nconst {qualify,ics}=(()=>{\n"+logic+"\nreturn {qualify,ics}})()\n"+engine+"\nreturn engine()})()\n"+app
if(/fetch\(|DatabaseSync|Buffer\.|db\.exec|require\(|\/calendar\//.test(script))throw Error('Unexpected server dependency')
const css=read('style.css').replace(/url\((assets\/[\w.]+)\)/g,(_,asset)=>{
  const mime=asset.endsWith('woff2')?'font/woff2':'image/webp'
  return 'url(data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,'..',asset)).toString('base64')+')'
})
const licenses=['Inter','InstrumentSerif'].map(n=>'<template><pre>'+read('../assets/License-'+n+'.txt').replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</pre></template>').join('\n')
const html=read('index.html')
  .replace(/<link rel="stylesheet".*/,()=>'<link rel="icon" href="data:,"><style>'+css+'</style>')
  .replace('Local demo','Browser demo').replace('Messages stay on this device.','No messages sent. Reload to reset.')
  .replace('<script src="app.js"></script>',()=>licenses+'\n<script>\n'+script+'\n</script>')
const dist=path.join(__dirname,'..','dist')
fs.mkdirSync(dist,{recursive:true})
fs.writeFileSync(path.join(dist,'leadflow-2.html'),html)
