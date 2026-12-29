'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {engine,slots,local,validate}=require('./engine')
const start=require('./server')
const t0=Date.parse('2026-12-29T12:00:00Z'),day=86400000
const alex={name:'Alex Morgan',email:'alex.morgan@example.com',service:'Full garden design',budget:'$30k – $75k',notes:'Plan a new garden with a terrace and outdoor dining.'}
function env(t){
 let now=t0
 const e=engine(':memory:',()=>now)
 t.after(e.close)
 const {action}=e
 const available=action('state').slots.filter(s=>!s.busy).map(s=>s.start)
 return {action,available,e,advance:n=>{now+=n}}
}
function find(s){return s.leads.find(l=>l.id===s.id)}
function args(l){return {id:l.id,rev:l.rev}}
test('form is validated on the server',()=>{
 for(const patch of [{name:'  '},{email:'none'},{email:'none@x..com'},{notes:'a'.repeat(651)},{budget:'0'},{service:'constructor'},{name:123}]){
   assert.throws(()=>validate({...alex,...patch}))
 }
})
test('missed call and duplicate web requests converge on one contact',t=>{
 const {action}=env(t)
 const first=action('call')
 assert.equal(action('call').info,'matched')
 const l=find(action('enquire',{...alex,email:'  ALEX.MORGAN@EXAMPLE.COM  '}))
 assert.equal(l.id,first.id)
 assert.equal(l.events.length,2)
 assert.equal(action('enquire',alex).info,'matched')
 assert.equal(action('state').leads.length,6)
 assert.equal(l.assessment.priority,'High')
})
test('duplicate booking, retry and reminder do not create a second booking',t=>{
 const {action,available}=env(t)
 let l=find(action('enquire',alex))
 const body={...args(l),start:available[0],fail:true}
 l=find(action('book',body))
 assert.equal(l.booking.message,'failed')
 assert.deepEqual(find(action('book',body)),l)
 const fixed=find(action('retry',args(l)))
 assert.equal(fixed.booking.id,l.booking.id)
 assert.equal(fixed.booking.message,'ready')
 assert.throws(()=>action('retry',args(l)),{status:412})
 const rem=find(action('remind',args(fixed)))
 assert.equal(rem.booking.reminder,'ready')
 assert.equal(rem.booking.id,l.booking.id)
 assert.deepEqual(find(action('enquire',{...alex,service:'Planting design'})),rem)
})
test('failed reschedule preserves original, success frees it and updates ICS UID sequence',t=>{
 const {action,available,e}=env(t)
 let l=find(action('enquire',alex))
 l=find(action('book',{...args(l),start:available[0]}))
 const first=e.calendar(l.id)
 action('hold',{start:available[1]})
 assert.throws(()=>action('book',{...args(l),start:available[1]}),{status:409})
 assert.equal(e.calendar(l.id),first)
 l=find(action('book',{...args(l),start:available[2]}))
 const second=e.calendar(l.id)
 assert.equal(first.match(/UID:.+/)[0],second.match(/UID:.+/)[0])
 assert.match(second,/SEQUENCE:1/)
 assert.equal(action('state').slots.find(s=>s.start===available[0]).busy,false)
 assert.equal(find(action('cancel',args(l))).booking,null)
 assert.throws(()=>e.calendar(l.id),{status:404})
 assert.equal(action('state').slots.find(s=>s.start===available[2]).busy,false)
})
test('invalid slot and stale edit rejected',t=>{
 const {action,available}=env(t)
 const l=find(action('enquire',alex))
 assert.throws(()=>action('book',{...args(l),start:'2099-02-04T08:00Z'}),{status:409})
 action('contact',args(l))
 assert.throws(()=>action('book',{...args(l),start:available[0]}),{status:412})
})
test('24-hour reminder becomes ready once, same contact can return after appointment',t=>{
 const {action,available,advance}=env(t)
 let l=find(action('enquire',alex))
 l=find(action('book',{...args(l),start:available[0]}))
 advance(Date.parse(available[0])-day-t0-1)
 const row=()=>action('state').leads.find(r=>r.id===l.id)
 assert.equal(row().booking.reminder,'scheduled')
 advance(1)
 assert.equal(row().booking.reminder,'ready')
 assert.equal(row().events.filter(e=>e.label.includes('Reminder')).length,1)
 advance(day+1800001)
 const next=find(action('enquire',alex))
 assert.equal(next.booking,null);assert.equal(next.id,l.id)
})
test('Melbourne wall time survives daylight saving changes and never offers weekends',()=>{
 for(const iso of ['2027-03-10','2027-09-13']){
  const now=Date.parse(iso), times=slots(now)
  assert.ok(times.length>150)
  for(const t of times){
   const d=local(t)
   assert.match(d,/T(09:00|10:00|11:30|13:00|14:30|16:00)$/)
   assert.ok(![0,6].includes(new Date(d.slice(0,10)).getUTCDay()))
   assert.ok(Date.parse(t)>now+day)
  }
 }
})
test('local data survives restart, reset restores exactly five fictional records',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lf2-test-')),file=path.join(dir,'test.sqlite')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 let e=engine(file)
 const l=find(e.action('enquire',alex));e.close()
 e=engine(file)
 assert.ok(e.action('state').leads.some(a=>a.id===l.id))
 assert.equal(e.action('reset').leads.length,5);e.close()
})
test('12 concurrent booking requests yield one winner, no outsider writes',async t=>{
 const server=start(':memory:')
 t.after(()=>server.close())
 await require('events').once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port
 const post=(cmd,d,origin=base)=>fetch(base+'/api/'+cmd,{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(d)})
 assert.equal((await post('reset',{},'https://example.com')).status,403)
 assert.equal((await fetch(base+'/server.js')).status,404)
 const leads=await Promise.all(Array.from({length:12},(_,i)=>post('enquire',{...alex,email:'sample'+i+'@example.com'}).then(r=>r.json())))
 const stamp=leads[0].slots.find(s=>!s.busy).start
 const result=await Promise.all(leads.map(s=>post('book',{...args(find(s)),start:stamp})))
 assert.equal(result.filter(r=>r.status===200).length,1)
 assert.equal(result.filter(r=>r.status===409).length,11)
 const db=await (await fetch(base+'/api/state')).json()
 assert.equal(db.leads.filter(l=>l.booking?.start===stamp).length,1)
})
