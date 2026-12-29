'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {engine}=require('./engine')
const allowed=new Set(['index.html','style.css','app.js','assets/inter.woff2','assets/italic.woff2','assets/serif.woff2','assets/hawthorn.webp'])
const types={'.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.woff2':'font/woff2'}
function start(file,port=0){
 const model=engine(file)
 const server=http.createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port
  const send=(data,status=200,type='application/json')=>{
    res.writeHead(status,{'Content-Type':type+(type.startsWith('text')?'; charset=utf-8':''),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",'Referrer-Policy':'no-referrer'})
    res.end(type==='application/json'?JSON.stringify(data):data)
  }
  try{
    if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host))return send({error:'Local use only.'},403)
    const p=req.url.split('?')[0]
    if(req.method==='GET'){
      if(p==='/api/state')return send(model.action('state'))
      if(/^\/calendar\/[0-9a-f-]{36}\.ics$/.test(p)){
        const data=model.calendar(p.slice(10,-4))
        res.setHeader('Content-Disposition','attachment; filename="Alder-Row-consultation.ics"')
        return send(data,200,'text/calendar')
      }
      const asset=p==='/'?'index.html':p.slice(1),type=types[path.extname(asset)]
      if(type&&allowed.has(asset)){
        const dir=asset.startsWith('assets/')?path.dirname(__dirname):__dirname
        return send(fs.readFileSync(path.join(dir,asset)),200,type)
      }
    }else if(req.method==='POST'&&/^\/api\/(enquire|call|book|reset|hold|remind|contact|retry|cancel)$/.test(p)){
      if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send({error:'Invalid request.'},403)
      let data=''
      req.setEncoding('utf8')
      for await(const chunk of req){data+=chunk;if(data.length>12000)return send({error:'Request too large.'},413)}
      let body
      try{body=JSON.parse(data)}catch{}
      if(!body||typeof body!=='object'||Array.isArray(body))return send({error:'Invalid input.'},400)
      return send(model.action(p.slice(5),body))
    }
    send({error:'Not found.'},404)
  }catch(e){if(!e.status)console.error(e);send({error:e.status?e.message:'Unable to complete this action.'},e.status||500)}
 })
 server.on('close',()=>model.close())
 return server.listen(port,'127.0.0.1',()=>console.log('LeadFlow 2.0 • http://127.0.0.1:'+server.address().port+'/'))
}
if(require.main===module){
 const dir=path.join(process.env.LOCALAPPDATA||require('node:os').homedir(),'LeadFlowDemo')
 fs.mkdirSync(dir,{recursive:true})
 start(path.join(dir,'studio-v2.sqlite'),48765)
}
module.exports=start
