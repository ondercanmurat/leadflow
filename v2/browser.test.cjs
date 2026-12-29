'use strict'
const test=require('node:test'),a=require('node:assert/strict'),{chromium}=require('playwright')
const serverStart=require('./server')
let browser,server,base
const errors=[]
test.before(async()=>{
 server=serverStart(':memory:');await require('node:events').once(server,'listening')
 base='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch(process.env.CHANNEL?{channel:process.env.CHANNEL}:{})
})
test.after(async()=>{await browser?.close();server?.close();a.deepEqual(errors,[])})
async function send(cmd,params={}){
 const r=await fetch(base+'/api/'+cmd,{method:'POST',headers:{origin:base,'Content-Type':'application/json'},body:JSON.stringify(params)})
 a.ok(r.ok);return r.json()
}
async function state(){return (await fetch(base+'/api/state')).json()}
async function open(t,width=1366){
 const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',locale:'en-AU'})
 t.after(()=>p.close())
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))errors.push(r.url())})
 await p.goto(base);await p.waitForSelector('.calendar .slot')
 return p
}
const act=(p,v)=>p.locator('[data-act="'+v+'"]').first().click()
const wait=(p,v)=>p.waitForSelector(v)
const review=async p=>{await p.locator('#details .primary').click();await wait(p,'.review')}
async function widthCheck(p){
 const dims=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll('dialog[open]')].map(e=>e.scrollWidth-e.clientWidth)])
 a.equal(dims[0],dims[1]);a.equal(dims[2]||0,0)
}
test.beforeEach(()=>send('reset'))
test('different browser sessions, same slot, automatic recovery with names preserved',async t=>{
 const [p,q]=await Promise.all([open(t),open(t,390)])
 for(const [i,b] of [p,q].entries()){
   await act(b,'next');await act(b,'sample')
   await b.fill('[name=email]','visitor'+i+'@example.com')
   await review(b)
 }
 await act(p,'confirm');await wait(p,'.done')
 await act(q,'confirm');await wait(q,'.warning')
 await act(q,'next');a.equal(await q.inputValue('[name=email]'),'visitor1@example.com')
 await review(q);await act(q,'confirm');await wait(q,'.done')
 const db=await state(),newcomers=db.leads.filter(l=>l.email.startsWith('visitor'))
 a.equal(newcomers.length,2);a.notEqual(newcomers[0].booking.start,newcomers[1].booking.start)
})
test('call + form + failed preview, retry, reminder, CSV and calendar',async t=>{
 const p=await open(t);await act(p,'tools');await p.check('#fail');await act(p,'call');await review(p)
 a.match(await p.innerText('.review'),/existing contact/)
 await act(p,'confirm');await wait(p,'.done')
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('.done a').click()])
 const file=require('node:fs').readFileSync(await download.path(),'utf8')
 a.match(file,/BEGIN:VEVENT/);a.doesNotMatch(file,/@example.com/)
 await act(p,'inspect');await wait(p,'dialog[open] .insight')
 a.match(await p.innerText('dialog'),/Missed call/);a.match(await p.innerText('dialog'),/Full garden redesign/)
 await act(p,'retry');await wait(p,'dialog .message p:not(.danger)');await act(p,'remind');await wait(p,'dialog .message p:nth-of-type(2)')
 await act(p,'close');await p.fill('#search','Alex')
 a.equal(await p.locator('button.row').count(),1)
 const [csv]=await Promise.all([p.waitForEvent('download'),act(p,'csv')])
 a.equal(require('node:fs').readFileSync(await csv.path(),'utf8').split('\r\n').length,2)
 await p.reload();await wait(p,'.calendar');await act(p,'tools');await act(p,'quick');await p.locator('#details .primary').click()
 await wait(p,'.done');a.match(await p.innerText('.done'),/Already booked/)
 a.equal((await state()).leads.length,6)
})
test('moving across time zones preserves UTC, rescheduling replaces event and cancellation frees it',async t=>{
 const p=await open(t,412)
 const selected=()=>p.locator('.slot[aria-pressed=true]').getAttribute('data-v')
 const first=await selected()
 for(const z of ['Europe/Istanbul','America/Los_Angeles','America/New_York','Europe/London','Etc/UTC','Australia/Melbourne']){
   await p.selectOption('#zone',z);a.equal(await selected(),first)
 }
 await act(p,'next');await act(p,'sample');await review(p);await act(p,'confirm');await wait(p,'.done')
 await act(p,'change');await wait(p,'.calendar')
 const next=await selected();a.notEqual(first,next)
 await act(p,'next');await act(p,'confirm');await wait(p,'.done')
 a.equal((await state()).leads[0].booking.start,next)
 await act(p,'inspect');await act(p,'cancelAsk');await act(p,'cancel');await wait(p,'dialog [data-act=schedule]')
 const db=await state();a.equal(db.leads[0].booking,null);a.equal(db.slots.find(x=>x.start===next).busy,false)
})
test('studio search, contact status, slot conflict rehearsal and reset',async t=>{
 const p=await open(t);await act(p,'desk');await p.fill('#search','James Chen');await act(p,'detail')
 await act(p,'contact');await wait(p,'dialog .Contacted');await act(p,'schedule');await wait(p,'.calendar')
 await act(p,'next');await act(p,'tools');await act(p,'hold');await act(p,'confirm');await wait(p,'.warning')
 await act(p,'next');await act(p,'confirm');await wait(p,'.done')
 await act(p,'tools');await act(p,'resetAsk');await act(p,'reset');await wait(p,'.calendar')
 a.equal((await state()).leads.filter(l=>l.booking).length,3)
})
test('untrusted form text stays text in CRM and CSV',async t=>{
 const p=await open(t)
 await act(p,'next');await act(p,'sample')
 await p.fill('[name=name]','=Test');await p.fill('[name=notes]','<img src=x onerror=alert(1)>')
 await review(p);await act(p,'desk');await act(p,'detail')
 a.equal(await p.locator('dialog img').count(),0);a.match(await p.innerText('dialog .notes'),/onerror/)
 await act(p,'close')
 const [csv]=await Promise.all([p.waitForEvent('download'),act(p,'csv')])
 a.match(require('node:fs').readFileSync(await csv.path(),'utf8'),/"'=Test"/)
})
test('calendar, client screens, desk and dialogs fit phone through desktop',async t=>{
 const p=await open(t)
 async function fit(){
   for(const width of [320,360,390,600,681,768,820,1024,1366,1920]){
     await p.setViewportSize({width,height:820});await widthCheck(p)
   }
 }
 await fit();await act(p,'next');await act(p,'sample');await fit();await review(p);await fit()
 await act(p,'confirm');await wait(p,'.done');await fit();await act(p,'inspect');await wait(p,'dialog[open]');await fit()
 await act(p,'close');await fit()
})
