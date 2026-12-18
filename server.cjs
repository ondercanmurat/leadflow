'use strict'
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const os=require('node:os')
const flow=require('./flow.js')
const host='127.0.0.1'
const mime={'.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2','.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8'}
const files=['index.html','style.css','workspace.css','responsive.css','flow.js','app.js',
  ...['hawthorn.webp','flinders.webp','fitzroy.webp','inter.woff2','serif.woff2','italic.woff2','License-InstrumentSerif.txt','License-Inter.txt'].map(f=>'assets/'+f)]
function serverFor(dir){
  fs.mkdirSync(dir,{recursive:true})
  const file=path.join(dir,'state-v1.json')
  function save(next){
    fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600})
    fs.renameSync(file+'.tmp',file)
    return next
  }
  let rows=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):save(flow.seed())
  return http.createServer(async (req,res)=>{
    const authority=host+':'+req.socket.localPort
    const json=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body))}
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
    if(req.headers.host!==authority || (req.headers.origin && req.headers.origin!=='http://'+authority))return json(403,{error:'Local requests only.'})
    const url=req.url.split('?')[0]
    try{
      if(req.method==='GET'||req.method==='HEAD'){
        if(url==='/api/leads')return json(200,{rows})
        const name=url==='/'?'index.html':url.slice(1)
        if(!files.includes(name))return json(404,{error:'Page unavailable.'})
        const body=fs.readFileSync(path.join(__dirname,name))
        res.writeHead(200,{'Content-Type':mime[path.extname(name)],'Content-Length':body.length})
        return res.end(req.method==='HEAD'?undefined:body)
      }
      if(req.method!=='POST'||!['/api/status','/api/reset','/api/enquire'].includes(url))return json(405,{error:'Unsupported request.'})
      if(req.headers.origin!=='http://'+authority || req.headers['content-type']?.split(';')[0]!=='application/json')return json(403,{error:'Use the local demo form.'})
      const chunks=[]
      let bytes=0
      for await(const chunk of req){
        bytes+=chunk.length
        if(bytes>12288)return json(413,{error:'Request too large.'})
        chunks.push(chunk)
      }
      let data
      try{data=JSON.parse(Buffer.concat(chunks).toString())}
      catch{return json(400,{error:'Invalid JSON.'})}
      const outcome=flow.apply(rows,url.slice(5),data)
      if(outcome.error)return json(400,outcome)
      if(outcome.rows!==rows) rows=save(outcome.rows)
      json(200,outcome)
    }catch{if(!res.headersSent)json(500,{error:'Cannot access the local demo store.'})}
  })
}
module.exports={serverFor}
if(require.main===module){
  const dir=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'LeadFlowDemo')
  const port=Number(process.env.LEADFLOW_PORT||48741)
  serverFor(dir).listen(port,host,()=>console.log('LeadFlow local preview at http://'+host+':'+port+'/'))
}
