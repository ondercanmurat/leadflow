'use strict'
const { randomUUID }=require('node:crypto')
const { DatabaseSync }=require('node:sqlite')
const { qualify,ics }=require('./intelligence')
const services={'Full garden design':'Amelia Grant','Planting design':'Henry Lin','Garden consultation':'Maya Patel'}
const budgets=['Under $10k','$10k – $30k','$30k – $75k','$75k+','Undecided']
const zone='Australia/Melbourne',hour=3600000,day=24*hour
const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const local=t=>parts.format(new Date(t)).replace(' ','T')
const iso=t=>new Date(t).toISOString()
function slots(now){
  const midnight=Date.parse(local(now).slice(0,10)+'T00:00Z'), list=[]
  for(let i=1;i<=53;i++){
    const d=midnight+i*day, wd=new Date(d).getUTCDay()
    if(!wd||wd===6||['01-01','12-25','12-26'].includes(iso(d).slice(5,10)))continue
    const offset=Date.parse(local(d)+'Z')-d
    for(const min of [540,600,690,780,870,960]){
      const start=d+min*60000-offset
      if(start>now+day)list.push(iso(start))
    }
  }
  return list
}
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function validate(d){
  const str=(v,max)=>{if(typeof v!=='string'||v.trim().length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v))fail('Please check your details.');return v.trim().replace(/\s+/g,' ')}
  const name=str(d.name,80),email=str(d.email,160).toLowerCase(),notes=str(d.notes,650)
  if(name.length<2||!/\p{L}/u.test(name))fail('Enter your name.')
  if(!/^[^\s@<>]+@[^\s@<>.]+(\.[^\s@<>.]+)+$/.test(email))fail('Check your email address.')
  if(typeof d.service!=='string'||!Object.hasOwn(services,d.service)||!budgets.includes(d.budget))fail('Select a service and budget.')
  return {name,email,notes,service:d.service,budget:d.budget}
}
const seeds=[
  ['Olivia Bennett','Full garden design',2,'A shaded outdoor dining area with a safe path to our pool in Kew. We have plans and are ready to start.',1],
  ['James Chen','Planting design',1,'Looking for low-maintenance native planting along the driveway.',null],
  ['Sofia Reed','Garden consultation',4,'Can you help us decide what to do with a small courtyard?',5],
  ['Theo Blake','Full garden design',3,'We need a complete garden design for a new build next spring.',9],
  ['Mia Collins','Planting design',4,'A few ideas for a balcony garden.',null]
]
function entry(fields,time){
  return {...fields,id:randomUUID(),owner:services[fields.service],assessment:qualify(fields),created:time,rev:1,seq:0,events:[{at:time,label:'Enquiry received'}],booking:null}
}
function schedule(start,id,seq,failed,now){
  return {id,start,end:iso(Date.parse(start)+30*60000),seq,created:iso(now),remindAt:iso(Date.parse(start)-day),message:failed?'failed':'ready',reminder:'scheduled'}
}
const caller={name:'Alex Morgan',email:'alex.morgan@example.com',service:'Full garden design',budget:'Undecided',notes:''}
function seed(now){
  const available=slots(now)
  return {blocked:[],leads:seeds.map(([name,service,b,notes,n],i)=>{
    const at=iso(now-(i+1)*hour*3)
    const l=entry({name,service,notes,budget:budgets[b],email:name.toLowerCase().replace(' ','.')+'@example.com'},at)
    if(n!==null){l.booking=schedule(available[n],randomUUID(),0,false,now-(i+1)*hour);l.events.push({at:l.booking.created,label:'Consultation booked'})}
    return l
  })}
}
function engine(file=':memory:',clock=Date.now){
  const db=new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS demo (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)')
  const load=db.prepare('SELECT data FROM demo WHERE id=1')
  const save=db.prepare('INSERT OR REPLACE INTO demo(id,data) VALUES(1,?)')
  if(!load.get())save.run(JSON.stringify(seed(clock())))
  function action(cmd,x={}){
    const now=clock(), at=iso(now)
    db.exec('BEGIN IMMEDIATE')
    try{
      let s=JSON.parse(load.get().data),lead,info=''
      const free=slots(now),busy=t=>s.blocked.includes(t)||s.leads.some(l=>l.booking?.start===t)
      const checkSlot=t=>{if(!free.includes(t)||busy(t))fail('That time is no longer available. Choose another time.',409)}
      function log(label){lead.events.push({at,label});lead.rev++}
      if(cmd==='reset')s=seed(now)
      else if(cmd==='call'){
        lead=s.leads.find(l=>l.email===caller.email)
        if(!lead){lead=entry(caller,at);lead.events=[];s.leads.unshift(lead)}
        if(!lead.called){lead.called=true;log('Missed call · sample contact matched')}
        else info='matched'
      }else if(cmd==='enquire'){
        const data=validate(x)
        lead=s.leads.find(l=>l.email===data.email)
        if(!lead){lead=entry(data,at);s.leads.unshift(lead);info='created'}
        else if(lead.booking&&Date.parse(lead.booking.end)>now)info='booked'
        else if(lead.booking){
          lead.previous=lead.booking;lead.booking=null;lead.seq=0;lead.contacted=null
          Object.assign(lead,data,{owner:services[data.service],assessment:qualify(data)});log('New enquiry after previous visit');info='updated'
        }
        else if(Object.keys(data).every(k=>data[k]===lead[k]))info='matched'
        else{Object.assign(lead,data,{owner:services[data.service],assessment:qualify(data)});log(lead.called?'Web form matched to existing contact':'Enquiry updated');info='updated'}
      }else if(cmd==='hold'){
        checkSlot(x.start);s.blocked.push(x.start)
      }else if(cmd!=='state'){
        lead=s.leads.find(l=>l.id===x.id)
        if(!lead)fail('This enquiry has been removed. Start again.',404)
        const b=lead.booking
        if(cmd==='book'&&b&&b.start===x.start)info='booked'
        else{
          if(x.rev!==lead.rev)fail('This record changed. Refresh the booking before continuing.',412)
          if(cmd==='book'){
            checkSlot(x.start)
            if(b&&Date.parse(b.start)<=now)fail('The original appointment has started.')
            if(b)lead.seq++
            lead.booking=schedule(x.start,b?.id||randomUUID(),lead.seq,x.fail===true,now)
            log(b?'Consultation rescheduled':'Consultation booked')
            log(x.fail===true?'Confirmation preview failed':'Confirmation preview ready')
          }else if(cmd==='contact'&&!b){if(!lead.contacted){lead.contacted=at;log('Marked as contacted')}}
          else if(!b)fail('No booking to change.')
          else if(cmd==='cancel'){
            if(Date.parse(b.start)<=now)fail('The appointment has started.')
            lead.booking=null;lead.seq=0;log('Booking and reminder cancelled')
          }else if(cmd==='retry'&&b.message==='failed'){b.message='ready';log('Confirmation preview restored')}
          else if(cmd==='remind'&&b.reminder==='scheduled'){b.reminder='ready';log('Reminder preview generated')}
          else fail('No pending action.')
        }
      }
      for(const row of s.leads){
        const b=row.booking
        if(b&&b.reminder==='scheduled'&&Date.parse(b.remindAt)<=now){b.reminder='ready';row.events.push({at,label:'Reminder preview ready'})}
      }
      const saved=JSON.stringify(s)
      if(saved!==load.get().data)save.run(saved)
      db.exec('COMMIT')
      return {...s,now:at,slots:free.map(start=>({start,busy:busy(start)})),services,budgets,id:lead?.id,info}
    }catch(err){db.exec('ROLLBACK');throw err}
  }
  return {action,close:()=>db.close(),calendar(id){
    const lead=action('state').leads.find(l=>l.id===id)
    if(!lead?.booking)fail('Booking not found.',404)
    const b=lead.booking
    return ics({id:b.id,start:b.start,end:b.end,owner:lead.owner,service:lead.service,sequence:b.seq,now:b.created})
  }}
}
module.exports={engine,slots,local,validate}
