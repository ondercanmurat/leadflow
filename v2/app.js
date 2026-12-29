'use strict'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const root=$('#main'),modal=$('#modal')
const paths={
 calendar:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16m-12 4h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 controls:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',
 arrow:'M3 12h17m-7-7 7 7-7 7',back:'M21 12H4m7-7-7 7 7 7',x:'M6 6l12 12M6 18 18 6',
 clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 7v5l3 2',
 video:'M3 5h13v14H3zM16 10l6-4v12l-6-4',tick:'M4 12l5 5 11-11',
 globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M2.5 12h19M12 2.5Q4 12 12 21.5Q20 12 12 2.5',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
 spark:'M10 3Q11 12 19 13 11 14 10 22 9 14 1 13 9 12 10 3ZM19 2v6m-3-3h6',
 mail:'M2 5h20v14H2zM2 6l10 8L22 6',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',refresh:'M20 10a8 8 0 1 0-1 7M20 3v7h-7',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',alert:'M12 3L1 21h22zM12 9v5m0 3v.1',
 leaf:'M12 22C-1 17 3 7 3 7Q12 10 12 22Q12 10 21 7S25 17 12 22ZM12 13Q6 7 12 1Q18 7 12 13Z'
}
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
$$('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(act,label,cls='',v='',attr='')=>`<button type="button" class="${cls}" data-act="${act}" data-v="${esc(v)}" ${attr}>${label}</button>`
const sample={name:'Alex Morgan',email:'alex.morgan@example.com',service:'Full garden design',budget:'$30k – $75k',notes:'We have plans for a full garden redesign in Carlton. We want a shaded terrace for entertaining and native plants. Can we start this spring?'}
let db,view='calendar',form={},date='',month='',choice='',lead,editing=false,info='',error='',query='',noticeTimer,working=false,failNext=false,deskPage='Enquiries'
let zone='Australia/Melbourne'
const zones={'Australia/Melbourne':'Melbourne','Europe/Istanbul':'Istanbul','Europe/London':'London','America/New_York':'New York','America/Los_Angeles':'Los Angeles','Etc/UTC':'UTC'}
const fmt=(t,opt,z=zone,lang='en-AU')=>new Intl.DateTimeFormat(lang,{timeZone:z,...opt}).format(new Date(t))
const dayOf=t=>fmt(t,{year:'numeric',month:'2-digit',day:'2-digit'},zone,'sv-SE')
const dt=d=>new Date(d+'T12:00:00Z')
const dateName=(d,long=false)=>fmt(dt(d),{weekday:long?'long':'short',day:'numeric',month:long?'long':'short'},'UTC')
const time=t=>fmt(t,{hour:'numeric',minute:'2-digit',hour12:true}).toLowerCase().replace(/\s+/g,' ')
const stamp=t=>dateName(dayOf(t))+' · '+time(t)
const longStamp=t=>stamp(t)+' · '+zones[zone]
const shift=(m,n)=>{let d=dt(m+'-01');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)}
const zoneField=()=>`<label class="zone">${icon('globe')}<select id="zone" aria-label="Time zone">${Object.entries(zones).map(([k,v])=>`<option ${k===zone?'selected':''} value="${k}">${v} (${fmt(view==='calendar'&&choice?choice:db.now,{timeZoneName:'shortOffset',hour:'numeric'},k).split(' ').at(-1)})</option>`).join('')}</select>${icon('down')}</label>`
function toast(msg){if(modal.open){let el=modal.querySelector('.dialog-error');if(!el){el=document.createElement('p');el.className='dialog-error warning';el.setAttribute('role','alert');modal.prepend(el)}el.textContent=msg;modal.scrollTop=0;return}const box=$('#notice');box.textContent=msg;box.classList.add('on');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>box.classList.remove('on'),3400)}
async function api(cmd='state',data={}){
 const res=await fetch('/api/'+cmd,cmd==='state'?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const out=await res.json()
 if(!res.ok)throw Object.assign(new Error(out.error),{status:res.status})
 db=out
 return out
}
function selectDate(d='',slot=''){
 const pick=db.slots.find(s=>s.start===slot&&!s.busy)||db.slots.find(s=>!s.busy&&dayOf(s.start)===d)||db.slots.find(s=>!s.busy)
 choice=pick?.start||''
 date=choice?dayOf(choice):dayOf(db.slots[0].start)
 month=date.slice(0,7)
}
function fresh(){
 form={name:'',email:'',service:Object.keys(db.services)[0],budget:'Undecided',notes:''}
 lead=null;editing=false;info='';error='';selectDate()
 if(Number(date.slice(-2))>24){const next=db.slots.find(s=>!s.busy&&dayOf(s.start).startsWith(shift(month,1)));if(next)selectDate('',next.start)}
}
function go(v,top=true){
 view=v;error='';draw()
 if(top){window.scrollTo(0,0);root.focus({preventScroll:true})}
}
function stepper(){
 const stage=['calendar','details','review','done'].indexOf(view)
 return `<ol class="steps">${['Schedule','Details','Confirm'].map((v,i)=>`<li ${stage===i?'aria-current="step"':''} class="${stage>=i?'reached':''}"><span>${stage>i?icon('tick'):i+1}</span>${v}</li>`).join('')}</ol>`
}
function garden(){
 return `<aside class="garden"><div class="brand"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 42Q3 42 2 21Q20 21 24 42ZM24 42Q45 42 46 21Q28 21 24 42ZM24 42Q20 22 6 16Q6 12 7 10Q23 16 24 42ZM24 42Q28 22 42 16Q42 12 41 10Q25 16 24 42ZM24 12V41M9 28Q16 36 24 42Q32 36 39 28M19 19Q19 10 24 3Q29 10 29 19"/></svg>Alder &amp; Row</div>
 <div><div class="eyebrow">Landscape design <em></em> Melbourne</div><h2>Let’s talk<br><i>gardens.</i></h2>
 <p>Meet your designer and explore the possibilities for your space.</p><div class="meta"><span>${icon('clock')}30 min</span><span>${icon('video')}Video call</span></div></div></aside>`
}
function calendar(){
 const today=dayOf(db.now),start=dt(month+'-01'),offset=(start.getUTCDay()+6)%7
 const groups={}
 for(const s of db.slots)(groups[dayOf(s.start)]??=[]).push(s)
 const end=dt(shift(month,1)+'-01');end.setUTCDate(0)
 const nav=(n,k)=>button('month',icon(k),'square',n,`aria-label="${n<0?'Previous':'Next'} month" ${Object.keys(groups).some(d=>d.startsWith(shift(month,n)))?'':'disabled'}`)
 const days=Array.from({length:end.getUTCDate()},(_,i)=>{
   const key=month+'-'+String(i+1).padStart(2,'0'),off=!groups[key]?.some(s=>!s.busy)
   return button('date',String(i+1),'day'+(today===key?' today':''),key,`aria-label="${dateName(key,true)}" aria-pressed="${date===key}" ${off?'disabled':''}`)
 }).join('')
 const dateSlots=groups[date]||[]
 return `<h1>${editing?'Reschedule your call':'Choose a date & time'}</h1>
 <div class="picker"><section><div class="month"><strong>${fmt(start,{month:'long',year:'numeric'},'UTC')}</strong><div>${nav(-1,'prev')}${nav(1,'next')}</div></div>
 <div class="days">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<small>'+d+'</small>').join('')}${'<span></span>'.repeat(offset)}${days}</div>${zoneField()}</section>
 <section class="times"><strong>${dateName(date)}</strong><div>${dateSlots.map(s=>button('time',time(s.start)+(s.start===choice?icon('tick'):''),'slot',s.start,`aria-pressed="${choice===s.start}" ${s.busy?'disabled':''}`)).join('')||'No times available'}</div></section></div>
 <div class="bottom"><div class="chosen">${icon('calendar')}${choice?stamp(choice):'Select a time'}</div>${button('next','Continue '+icon('arrow'),'primary','',choice?'':'disabled')}</div>`
}
function options(values,active){return values.map(x=>`<option ${x===active?'selected':''}>${esc(x)}</option>`).join('')}
function details(){
 return `<div class="line"><h1>Your details</h1>${button('sample',icon('spark')+' Use sample','soft')}</div><p class="sub">${longStamp(choice)} · 30 min</p>
 <form id="details"><div class="fields">
 <label>Full name<input name="name" autocomplete="off" placeholder="Alex Morgan" required minlength="2" maxlength="80" value="${esc(form.name)}"></label>
 <label>Email address<input name="email" type="email" autocomplete="off" placeholder="alex@example.com" required maxlength="160" value="${esc(form.email)}"></label>
 <label>Project type<select name="service">${options(Object.keys(db.services),form.service)}</select></label>
 <label>Budget (AUD)<select name="budget">${options(db.budgets,form.budget)}</select></label></div>
 <label>What would you like to discuss?<textarea name="notes" maxlength="650" rows="4" placeholder="Tell us a little about your garden…">${esc(form.notes)}</textarea></label>
 <div class="bottom">${button('back',icon('back')+' Schedule','link')}<button class="primary">Review booking ${icon('arrow')}</button></div></form>`
}
function summary(l,t){
 return `<div class="summary"><strong>${dateName(dayOf(t),true)}</strong><p>${time(t)} – ${time(new Date(+new Date(t)+1800000))} · ${zones[zone]}</p>
 <div>${icon('video')}${l.service} with ${l.owner}</div>
 <div>${icon('user')}<span>${esc(l.name)} · ${esc(l.email)}</span></div></div>`
}
function review(){
 return `<h1>Review your booking</h1><p class="sub">${editing?'Your original time stays reserved until you confirm.':'Check the details of your 30-minute video call.'}</p>${summary(lead,choice)}
 <p class="hint">${info==='matched'||info==='updated'?'We matched this email to an existing contact. ':''}Your time is reserved once you confirm.</p>
 <div class="bottom">${button('back',icon('back')+(editing?' Schedule':' Details'),'link')}${button('confirm',editing?'Confirm new time':'Confirm booking','primary')}</div>`
}
function done(){
 const b=lead.booking
 return `<div class="round">${icon('tick')}</div><h1>${info==='booked'?'Already booked':editing?'Time updated':'You’re booked!'}</h1>
 <p class="sub">${b.message==='failed'?'The booking is saved. Review the failed preview in Studio desk.':info==='booked'?'There’s already a booking for this email. We kept the original time.':'Your consultation is saved in this demo. Add it to your calendar below.'}</p>
 ${summary(lead,b.start)}
 <div class="actions"><a class="primary" href="/calendar/${lead.id}.ics" download>${icon('download')} Add to calendar</a>${button('change','Reschedule','secondary',lead.id)}</div>
 <div class="bottom">${button('again','New booking','link')}${button('inspect','View in studio '+icon('arrow'),'link',lead.id)}</div>`
}

const rowBy=id=>db.leads.find(l=>l.id===id)
const stateOf=l=>l.booking?(l.booking.end>db.now?'Booked':'Past'):l.contacted?'Contacted':'New'
const initials=l=>esc(l.name.split(' ').slice(0,2).map(v=>Array.from(v)[0]).join('').toUpperCase())
const flag=l=>l.booking?.message==='failed'
function desk(){
 const upcoming=db.leads.filter(l=>stateOf(l)==='Booked')
 const needs=db.leads.filter(flag)
 return `<div class="desk"><div class="line"><div><div class="eyebrow">Alder &amp; Row</div><h1>Studio desk</h1></div><div class="actions">${button('csv',icon('download')+' Export CSV','secondary')}${button('again','New booking '+icon('arrow'),'primary')}</div></div>
 <section class="stats">${[['Enquiries',db.leads.length,'user'],['Upcoming',upcoming.length,'calendar'],['To contact',db.leads.filter(l=>stateOf(l)==='New').length,'mail'],['Failed previews',needs.length,'alert']].map(([k,n,i])=>button('stat',`${icon(i)} <span>${k}</span><strong>${n}</strong>`,k===deskPage?'active':'',k)).join('')}</section>
 <div class="table"><div class="line toolbar"><label class="search">${icon('search')}<input id="search" aria-label="Search enquiries" placeholder="Search name, email or designer" value="${esc(query)}"></label>${zoneField()}</div><div id="rows"></div></div></div>`
}
function selection(){
 const rows=db.leads.filter(l=>[l.name,l.email,l.owner,l.service].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&
 (deskPage==='Upcoming'?stateOf(l)==='Booked':deskPage==='To contact'?stateOf(l)==='New':deskPage==='Failed previews'?flag(l):true))
 if(deskPage==='Upcoming')rows.sort((a,b)=>a.booking.start.localeCompare(b.booking.start))
 return rows
}
function renderRows(){
 const list=selection()
 $('#rows').innerHTML=`<div class="row labels"><span>Client</span><span>Project</span><span>Next call</span><span>Status</span></div>`+
 (list.map(l=>button('detail',`<span class="client"><b>${initials(l)}</b><span>${esc(l.name)}<small>${esc(l.email)}</small></span></span>
 <span>${l.service}<small>${l.owner}</small></span><span>${l.booking?stamp(l.booking.start):'Unscheduled'}<small class="${flag(l)?'danger':''}">${flag(l)?'Preview failed':l.booking?'Video call':esc(l.assessment.priority)+' priority'}</small></span>
 <span class="badge ${stateOf(l)}">${stateOf(l)}</span>${icon('next')}`,'row',l.id)).join('')||'<p class="empty">No matching enquiries.</p>')
}
function popup(title,body){
 modal.innerHTML=`<div class="line"><h2 id="dialog-title">${esc(title)}</h2>${button('close',icon('x'),'square','','aria-label="Close"')}</div>${body}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function detail(id){
 const l=rowBy(id);if(!l)return
 const b=l.booking,a=l.assessment
 popup(l.name,`<p class="sub">${esc(l.email)}</p><div class="line"><strong>${l.service}</strong><span class="badge ${stateOf(l)}">${stateOf(l)}</span></div>
 <p class="sub">${l.owner} · ${l.budget}</p><p class="notes">${esc(l.notes)||'No project notes.'}</p>
 <section class="insight"><strong>${icon('spark')} Local AI · ${esc(a.intent)}</strong>
 <p>${esc(a.priority)} priority · ${esc(a.reason)}</p><small>Suggested question</small><p>${esc(a.question)}</p></section>
 ${b?`<h3>${longStamp(b.start)}</h3>
 ${stateOf(l)==='Booked'?`<div class="actions">${button('change','Reschedule','secondary',id)}${button('cancelAsk','Cancel booking','link danger',id)}</div>`:''}
 <div class="message"><strong>${icon('mail')} Confirmation preview</strong>
 ${flag(l)?`<p class="danger">Preview failed. Your booking is safe.</p>${button('retry','Retry preview','secondary',id)}`:`<p>Hi ${esc(l.name.split(' ')[0])}, your 30-minute call with ${l.owner} is booked for ${longStamp(b.start)}.</p>`}
 <small>Reminder · ${longStamp(b.remindAt)}</small>
 ${b.reminder==='ready'?`<p>Hi ${esc(l.name.split(' ')[0])}, a quick reminder about your garden consultation on ${longStamp(b.start)}.</p>`:button('remind','Preview 24-hour reminder','link',id)}
 </div>`:`<div class="actions">${button('schedule','Schedule call','primary',id)}${l.contacted?'':button('contact','Mark contacted','secondary',id)}</div>`}
 <h3>Activity${l.called?' · Matched contact':''}</h3><ul class="history">${l.events.slice().reverse().map(e=>`<li>${esc(e.label)}<small>${stamp(e.at)}</small></li>`).join('')}</ul>
 <p class="hint">Local demo. No messages are sent.</p>`)
}
function tools(){
 popup('Demo tools',`<p class="sub">Use fictional details. No email or calendar account is connected.</p>
 <section class="tool"><strong>Try a sample booking</strong><p>Start with Alex’s garden brief and an available time. Repeat to test duplicate detection.</p>${button('quick','Load sample','secondary')}</section>
 <section class="tool"><strong>Missed call + web form</strong><p>Log a missed call from Alex, a sample contact with a known email. Submit the matching form to see one client history.</p>${button('call','Log call & load form','secondary')}</section>
 <section class="tool"><strong>Simulate a scheduling conflict</strong><p>Reserve the selected time for another visitor. The next booking attempt will suggest a different slot.</p>${button('hold','Take selected slot','secondary','',choice&&['calendar','details','review'].includes(view)?'':'disabled')}</section>
 <section class="tool"><label class="check"><input id="fail" type="checkbox" ${failNext?'checked':''}> Fail the next confirmation preview</label><p>Retry it in Studio desk without making a new booking.</p></section>
 ${button('resetAsk',icon('refresh')+' Reset sample data','link danger')}`)
}
function draw(){
 const deskView=view==='desk'
 $('[data-act="home"]').setAttribute('aria-pressed',!deskView)
 $('[data-act="desk"]').setAttribute('aria-pressed',deskView)
 if(deskView){root.innerHTML=desk();renderRows();return}
 root.innerHTML=`<article class="shell">${garden()}<section class="content ${view}">${view==='done'?'':stepper()}${error?`<div role="alert" class="warning">${icon('alert')}${esc(error)}</div>`:''}${({calendar,details,review,done})[view]()}</section></article>`
}
function csv(){
 const record=a=>a.map(v=>{let t=String(v??'');return '"'+(/^[\s]*[=+@\-\t\r\n]/.test(t)?"'":'')+t.replaceAll('"','""')+'"'}).join(',')
 const data=[record(['Client','Email','Service','Designer','Budget AUD','Status','Appointment UTC','Priority','Notes']),...selection().map(l=>record([l.name,l.email,l.service,l.owner,l.budget,stateOf(l),l.booking?.start,l.assessment.priority,l.notes]))].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',data],{type:'text/csv'}));a.download='leadflow-enquiries.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
async function run(fn){
 if(working)return
 working=true
 try{await fn()}catch(e){
  if(e.status===409){
    await api();selectDate(date);go('calendar')
    error='That time was just taken. '+(choice?'We’ve selected another opening. Please check it before continuing.':'Try again later.');draw()
  }else if(e.status===412||e.status===404){modal.close();await api();fresh();go('desk');toast(e.message)}
  else toast(e.status?e.message:'Could not reach the local studio. Please try again.')
 }finally{working=false}
}
const byLead=l=>({id:l.id,rev:l.rev})
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id!=='details')return
 form=Object.fromEntries(new FormData(e.target))
 run(async()=>{const d=await api('enquire',form);lead=rowBy(d.id);info=d.info;go(lead.booking?'done':'review')})
})
document.addEventListener('input',e=>{
 if(e.target.closest('#details'))form=Object.fromEntries(new FormData($('#details')))
 if(e.target.id==='search'){query=e.target.value;renderRows()}
})
document.addEventListener('change',e=>{
 if(e.target.id==='zone'){zone=e.target.value;if(choice){date=dayOf(choice);month=date.slice(0,7)}draw()}
 if(e.target.id==='fail')failNext=e.target.checked
})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act],.logo');if(!b||b.disabled)return
 e.preventDefault()
 const a=b.dataset.act||'home',v=b.dataset.v
 run(async()=>{
   if(a==='close')return modal.close()
   if(a==='tools')return tools()
   if(a==='csv')return csv()
   if(a==='stat'){deskPage=v;query='';draw();return}
   if(a==='detail')return detail(v)
   if(a==='resetAsk')return popup('Reset demo?',`<p>Replace all local bookings and enquiries with the five sample records?</p><div class="actions">${button('close','Keep data','secondary')}${button('reset','Reset demo','primary')}</div>`)
   if(a==='cancelAsk')return popup('Cancel booking?',`<p>The time will become available again. The enquiry stays in Studio desk. Remove any previously imported calendar event manually.</p><div class="actions">${button('detail','Keep booking','secondary',v)}${button('cancel','Cancel booking','primary',v)}</div>`)
   if(['cancel','contact','retry','remind'].includes(a)){
     await api(a,byLead(rowBy(v)));draw();detail(v);return
   }
   if(a==='desk'||a==='inspect'){
     await api();query='';deskPage='Enquiries';go('desk');if(a==='inspect')detail(v);return
   }
   if(['home','again','quick','reset'].includes(a)){
     modal.close();await api(a==='reset'?'reset':'state')
     if(a==='reset'){zone='Australia/Melbourne';failNext=false}
     fresh()
     if(a==='quick')form={...sample}
     go(a==='quick'?'details':'calendar');return
   }
   if(a==='call'){
     modal.close();const d=await api('call');fresh();form={...sample};go('details')
     toast(d.info==='matched'?'Call already recorded. No duplicate created.':'Sample call recorded. Review the matching form.');return
   }
   if(a==='sample'){form={...sample};draw();return}
   if(a==='hold'){
     modal.close()
     const old=db;await api('hold',{start:choice});db=old;toast('Another visitor took this time. Continue to test recovery.');return
   }
   if(a==='schedule'||a==='change'){
     modal.close();await api();fresh();lead=rowBy(v);if(!lead)return go('desk')
     editing=true;form={...lead};selectDate(lead.booking?dayOf(lead.booking.start):'');go('calendar');return
   }
   if(a==='month'){
     const m=shift(month,Number(v)),s=db.slots.find(s=>!s.busy&&dayOf(s.start).startsWith(m))
     if(s)selectDate('',s.start);else{month=m;date=m+'-01';choice=''}
     error='';draw();return
   }
   if(a==='date'){selectDate(v);error='';draw();return}
   if(a==='time'){choice=v;error='';draw();return}
   if(a==='next'&&choice)return go(editing?'review':'details')
   if(a==='back')return go(view==='review'&&!editing?'details':'calendar')
   if(a==='confirm'){
     const d=await api('book',{...byLead(lead),start:choice,fail:failNext})
     info=d.info;lead=rowBy(d.id);failNext=false;go('done')
   }
 })
})
async function init(){
 try{await api();fresh();go('calendar')}catch{root.innerHTML='<p>Unable to open LeadFlow. Start the local server and reload.</p>'}
}
init()

