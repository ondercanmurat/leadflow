'use strict'
;(() => {
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const pictures = $$('.slides img')
const gardens = [
  ['Hawthorn House','Hawthorn, Melbourne','A timber home overlooking a pool, framed by trees and flowering grasses','Wide stone steps link the family terrace to the pool. Native grasses soften the edges while the old canopy tree keeps the path cool in summer.'],
  ['Fitzroy Courtyard','Fitzroy, Melbourne','Timber bench in a shaded brick courtyard with ferns','We kept the original brick wall and tucked a timber bench beneath the tree canopy. Layers of ferns turn a narrow side passage into a quiet place to sit.'],
  ['Flinders Retreat','Mornington Peninsula','Curving path between coastal grasses with a sea view','A winding path follows the slope towards the water. Low coastal planting leaves the horizon open and shelters a small spot for morning coffee.']
]
const shapes={
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/>',
  inbox:'<path d="M3 13l3-9h12l3 9v6a1 1 0 01-1 1H4a1 1 0 01-1-1zM3 13h5l2 3h4l2-3h5"/>',
  reset:'<path d="M3 4v6h6M4 9a8.5 8.5 0 1 1 1 9"/>',
  play:'<path d="M5 4c0-1 1-1.6 2-1l13 8q1.5 1 0 2L7 21c-1 .6-2 0-2-1Z" stroke="none" fill="currentColor"/>',
  up:'<path d="M5 19 19 5M6 5h13v13"/>',
  right:'<path d="M3 12h18m-8-8 8 8-8 8"/>',
  left:'<path d="M21 12H3m8-8-8 8 8 8"/>',
  menu:'<path d="M2 9h20M2 16h20"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0110 0v3m-5 5v1"/>',
  spark:'<path d="M10 4c1 7 2 8 8 9-6 1-7 2-8 9-1-7-2-8-8-9 6-1 7-2 8-9Zm8-3v6m-3-3h6"/>',
  check:'<path d="m5 12 4.5 4.5L20 6" stroke-width="2.3"/>',
  mail:'<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
  people:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a7 6 0 0114 0v1M16 4a4 4 0 010 8m2 3q4 1 4 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18M9 16l2 2 4-4"/>',
  bell:'<path d="M3 17c5-6 0-13 9-13s4 7 9 13H3ZM10 20q2 3 4 0M12 2v2"/>'
}
const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[name]+'</svg>'
const icon = name => '<i data-i="'+name+'">'+svg(name)+'</i>'
$$('[data-i]').forEach(i=>i.innerHTML=svg(i.dataset.i))
const safe = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let slide=0, selected=null, rows=[], preview='team', playback=0, auto=false, busy=false, toastTimer
const form=$('#request'), dialog=$('#contact')
const offline=document.documentElement.hasAttribute('data-offline') || location.protocol!=='http:' || location.hostname!=='127.0.0.1'
const key='leadflow.alder.v1'
let persist=true
function showHint(){
  $('#storage-info').textContent=(offline ? (persist?'Saved in this browser.':'Temporary session. Storage is unavailable.'):'Saved on this computer.')+' Team alerts and emails are previews only.'
}
function notify(message){
  clearTimeout(toastTimer)
  $('#toast').textContent=message
  $('#toast').hidden=false
  toastTimer=setTimeout(()=>$('#toast').hidden=true,3200)
}
function save(data){
  try{localStorage.setItem(key,JSON.stringify(data))}catch{persist=false}
  showHint()
}
async function api(action,data){
  if(offline){
    if(!action){
      let saved
      try{saved=JSON.parse(localStorage.getItem(key))}catch{persist=false}
      const valid = r => Number.isSafeInteger(r?.id) && !LeadFlow.validate(r).error &&
        ['owner','notes','name','email'].every(k=>typeof r[k]==='string') &&
        LeadFlow.statuses.includes(r.status) && Number.isFinite(r.updated)
      if(!Array.isArray(saved)||!saved.length||!saved.every(valid)){saved=LeadFlow.seed();save(saved)}
      return {rows:saved}
    }
    const result=LeadFlow.apply(rows,action,data)
    if(result.rows) save(result.rows)
    return result
  }
  const res=await fetch('/api/'+(action||'leads'),action?{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data||{}),signal:AbortSignal.timeout(4500)
  }:{cache:'no-store',signal:AbortSignal.timeout(4500)})
  if(!res.ok && res.status!==400) throw new Error('Local server unavailable')
  return res.json()
}
function setMenu(on){
  $('.menu').setAttribute('aria-expanded',String(on))
  $('.menu').setAttribute('aria-label',on?'Close studio menu':'Open studio menu')
  $('.menu i').innerHTML=svg(on?'close':'menu')
  $('#site-links').classList.toggle('show',on)
}
$('.menu').onclick=()=>setMenu(!$('#site-links').classList.contains('show'))
document.addEventListener('click',e=>{
  if($('#site-links').classList.contains('show') && !e.composedPath().includes($('.menu')))setMenu(false)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape') setMenu(false)})
function changeSlide(n){
  slide=(n+gardens.length)%gardens.length
  pictures.forEach((img,i)=>img.classList.toggle('on',i===slide))
  $('#slide-name').textContent=gardens[slide][0]
  $('#slide-no').textContent='0'+(slide+1)
  $('.track b').style.width=(slide+1)*100/gardens.length+'%'
}
$('#prev').onclick=()=>changeSlide(slide-1)
$('#next').onclick=()=>changeSlide(slide+1)
let start
$('.hero').addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true})
$('.hero').addEventListener('touchend',e=>{
  if(!start)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*2)changeSlide(slide+(dx<0?1:-1))
},{passive:true})
function project(i){
  const [name,area,alt,copy]=gardens[i]
  $('#project-content').innerHTML='<img alt="'+alt+'"><div class="project-copy"><div class="kicker">'+area+'</div><h2 id="project-title">'+name+'</h2><p>'+copy+'</p><button class="dark-btn">Start a project '+icon('up')+'</button></div>'
  $('#project-content img').src=pictures[i].src
  $('#project-content button').onclick=()=>{
    $('#project').close()
    openForm()
    form.elements.notes.value='I’m interested in a garden inspired by '+name+'. '
  }
  $('#project').showModal()
  $('#project').scrollTop=0
}
$('#featured').onclick=()=>project(slide)
gardens.forEach(([name,area,alt],i)=>{
  const card=document.createElement('button')
  card.className='garden'
  card.innerHTML='<div><img alt="'+alt+'" loading="lazy"></div><span>'+name+icon('up')+'</span><small>'+area+'</small>'
  card.querySelector('img').src=pictures[i].src
  card.onclick=()=>project(i)
  $('#gallery').append(card)
})
function view(inbox){
  $('#website').hidden=inbox
  $('#inbox').hidden=!inbox
  $('#in-tab').setAttribute('aria-pressed',String(inbox))
  $('#web-tab').setAttribute('aria-pressed',String(!inbox))
  if(location.hash) {try{history.replaceState(null,'',location.href.split('#')[0])}catch{}}
  window.scrollTo({top:0,behavior:'instant'})
  if(inbox)render()
}
$('#web-tab').onclick=()=>view(false)
$('#in-tab').onclick=()=>view(true)
function cancelRun(){
  auto=false
  clearTimeout(playback)
  $('#run span').textContent='Run demo'
  $('#run').disabled=false
}
$$('dialog').forEach(d=>{
  d.addEventListener('click',e=>{
    const b=d.getBoundingClientRect()
    if(e.target.closest('[data-close]') || (e.target===d && (e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))) d.close()
  })
})
dialog.addEventListener('close',cancelRun)
function clearError(){
  $('#form-error').hidden=true
  $$('[aria-invalid]').forEach(input=>input.removeAttribute('aria-invalid'))
}
function showError(error,field){
  $('#form-error').textContent=error
  $('#form-error').hidden=false
  if(field){
    form.elements[field].setAttribute('aria-invalid','true')
    form.elements[field].focus()
  }
}
function openForm(){
  if(busy)return
  cancelRun()
  form.reset()
  clearError()
  $('#receipt').hidden=true
  $('#entry').hidden=false
  dialog.setAttribute('aria-labelledby','form-title')
  $('#form-hint').textContent='Local demo only. No emails or messages will be sent.'
  dialog.showModal()
  dialog.scrollTop=0
}
function fill(){
  clearError()
  for(const [field,value] of Object.entries(LeadFlow.sample)) form.elements[field].value=value
}
form.addEventListener('input',()=>{
  clearError()
  if(auto){cancelRun();$('#form-hint').textContent='Demo paused. You can edit these details and submit manually.'}
})
$('#fill').onclick=()=>{cancelRun();fill();$('#form-hint').textContent='Local demo only. No emails or messages will be sent.'}
$$('[data-contact], #add').forEach(btn=>btn.onclick=openForm)
$('#run').onclick=()=>{
  if(busy)return
  view(false)
  openForm()
  auto=true
  $('#run').disabled=true
  $('#run span').textContent='Running…'
  $('#form-hint').textContent='Running demo. Edit any field to take over.'
  const fields=Object.entries(LeadFlow.sample)
  function next(){
    if(!auto||!dialog.open)return
    const [name,value]=fields.shift()
    const control=form.elements[name]
    control.value=value
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      control.animate([{background:'#d3efd9'},{background:'#fff'}],{duration:680})
    playback=fields.length ? setTimeout(next,340) : setTimeout(()=>{if(auto&&dialog.open)form.requestSubmit()},1300)
  }
  playback=setTimeout(next,300)
}
function inspectLead(){
  dialog.close()
  cancelRun()
  $('#filter').value=''
  $('#search').value=''
  preview='team'
  view(true)
  $('#leads').scrollTop=0
  reveal()
}
function reveal(){
  if(window.innerWidth<=850)$('#detail').scrollIntoView({block:'start',behavior:'instant'})
  else $('#leads [aria-pressed=true]')?.scrollIntoView({block:'nearest',behavior:'instant'})
}
form.onsubmit=async event=>{
  event.preventDefault()
  clearTimeout(playback)
  if(busy)return
  clearError()
  const data=Object.fromEntries(new FormData(form))
  const check=LeadFlow.validate(data)
  if(check.error){cancelRun();showError(check.error,check.field);return}
  busy=true
  $('#submit').disabled=true
  try{
    const answer=await api('enquire',data)
    if(answer.error){cancelRun();showError(answer.error,answer.field);return}
    rows=answer.rows
    selected=answer.id
    $('#filter').value=''
    $('#search').value=''
    preview='team'
    render()
    if(!dialog.open)return
    const lead=rows.find(r=>r.id===selected)
    const title={created:'Enquiry received',updated:'Enquiry updated',duplicate:'Already received'}[answer.result]
    const note=answer.result==='duplicate'?'We found this exact enquiry in the inbox. No extra entry or alert was created.':
      'Thanks, '+safe(lead.name.split(' ')[0])+'. Your '+(answer.result==='updated'?'updated ':'')+'enquiry is with '+safe(lead.owner)+'. You can expect a reply within one business day.'
    $('#entry').hidden=true
    dialog.setAttribute('aria-labelledby','result-heading')
    const receipt=$('#receipt')
    receipt.innerHTML='<div class="tick">'+icon('check')+'</div><h2 id="result-heading">'+title+'</h2><p>'+note+'</p><button id="view-lead" class="dark-btn">View in lead inbox '+icon('right')+'</button><p class="subtle">'+(auto?'Opening the inbox… ':'')+'Local demo. No messages sent.</p>'
    receipt.hidden=false
    $('#view-lead').onclick=inspectLead
    $('#view-lead').focus()
    if(auto)playback=setTimeout(inspectLead,1650)
  }catch{cancelRun();showError('We couldn’t confirm the save. Check your local server and try again.')}
  finally{busy=false;$('#submit').disabled=false}
}

function stamp(when){
  const mins=Math.floor((Date.now()-when)/60000)
  if(mins<1)return 'Just now'
  if(mins<60)return mins+'m ago'
  if(mins<1440)return Math.floor(mins/60)+'h ago'
  return new Date(when).toLocaleDateString('en-AU',{day:'numeric',month:'short'})
}
function avatar(r){
  const words=r.name.split(' ')
  const letters=words[0][0]+(words.length>1?words.at(-1)[0]:'')
  return '<span class="avatar av'+(r.id%5)+'" aria-hidden="true">'+safe(letters.toUpperCase())+'</span>'
}
function filtered(){
  const q=$('#search').value.trim().toLowerCase(), filter=$('#filter').value
  return rows.filter(r=>(!filter||filter===r.status) && [r.name,r.service,r.owner,r.email,r.notes].join(' ').toLowerCase().includes(q))
}
function render(){
  const stats=['All enquiries',...LeadFlow.statuses]
  const counts=stats.map((key,i)=>i?rows.filter(r=>r.status===key).length:rows.length)
  $('#new-count').textContent=counts[1]
  $('#new-count').hidden=!counts[1]
  $('#stats').innerHTML=stats.map((label,i)=>'<div class="stat"><div class="stat-icon '+(i?label.toLowerCase():'')+'">'+icon(['people','inbox','mail','calendar'][i])+'</div><div><small>'+label+'</small><b>'+counts[i]+'</b></div></div>').join('')
  const list=filtered()
  if(!list.some(r=>r.id===selected))selected=list[0]?.id
  $('#export').disabled=!list.length
  $('#export').title='Export visible enquiries'
  $('#leads').innerHTML=list.map(r=>'<button class="lead" aria-pressed="'+(selected===r.id)+'">'+avatar(r)+
    '<span class="lead-info"><span class="lead-top"><strong>'+safe(r.name)+'</strong><time>'+stamp(r.updated)+'</time></span><span class="lead-sub">'+safe(r.service)+'</span></span><span class="pill '+safe(r.status.toLowerCase())+'">'+safe(r.status)+'</span></button>').join('')||'<p class="empty">No matches. Try another name or status.</p>'
  $$('.lead').forEach((btn,i)=>btn.onclick=()=>{
    selected=list[i].id;preview='team'
    $$('.lead').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
    detail();reveal()
  })
  detail()
}
function detail(){
  const r=rows.find(r=>r.id===selected)
  const box=$('#detail')
  if(!r){box.innerHTML='<p class="empty">Select an enquiry to see its details.</p>';return}
  const select=LeadFlow.statuses.map(x=>'<option '+(x===r.status?'selected':'')+'>'+x+'</option>').join('')
  const facts=[['Project type',r.service],['Budget (AUD)',r.budget],['Assigned to',r.owner]].map(([k,v])=>'<div><small>'+k+'</small><b>'+safe(v)+'</b></div>').join('')
  const steps=['Captured','Assigned','Previews ready'].map(step=>'<span><i class="tick">'+icon('check')+'</i>'+step+'</span>').join(icon('right'))
  box.innerHTML='<div class="identity">'+avatar(r)+'<div><h2>'+safe(r.name)+'</h2><p>'+safe(r.email)+'</p></div><select id="stage" aria-label="Enquiry status" class="'+safe(r.status.toLowerCase())+'">'+select+'</select></div>'+
    '<div class="facts">'+facts+'</div><div class="notes"><small>Project notes</small><p>'+safe(r.notes||'No notes provided.')+'</p></div>'+
    '<div class="activity">'+steps+'</div><div class="notify"><div class="notify-nav"><button id="team">'+icon('bell')+'Team alert</button><button id="email">'+icon('mail')+'Email reply</button><span class="preview-label">Preview only</span></div><div class="preview-box" aria-live="polite"></div></div>'
  function notification(type){
    preview=type
    const msg=LeadFlow.messages(r)
    const email=preview==='email'
    $('#team').setAttribute('aria-pressed',String(!email))
    $('#email').setAttribute('aria-pressed',String(email))
    const when=new Date(r.updated).toLocaleString('en-AU',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
    $('.preview-box').innerHTML='<small>'+safe(email?'To '+r.email:'#garden-enquiries')+' · '+safe(when)+'</small><b>'+safe(email?msg.subject:msg.title)+'</b><p>'+safe(email?msg.receipt:msg.alert)+'</p>'
  }
  notification(preview)
  $('#team').onclick=()=>notification('team')
  $('#email').onclick=()=>{
    notification('email')
    if($('.preview-box').getBoundingClientRect().bottom>innerHeight)
      $('.notify').scrollIntoView({block:'nearest'})
  }
  $('#stage').onchange=async e=>{
    const status=e.target.value
    if(busy){e.target.value=r.status;return}
    busy=true
    e.target.disabled=true
    try{
      const answer=await api('status',{id:r.id,status})
      if(answer.error)throw new Error()
      rows=answer.rows;render()
      notify(r.name+' moved to '+status+'.')
    }catch{detail();notify('Status not saved. Please try again.')}
    finally{busy=false}
  }
}
for(const input of [$('#search'),$('#filter')])input.oninput=()=>{preview='team';render();$('#leads').scrollTop=0}
$('#export').onclick=()=>{
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([LeadFlow.csv(filtered())],{type:'text/csv;charset=utf-8'}))
  a.href=url;a.download='LeadFlow-enquiries.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
$$('.reset').forEach(btn=>btn.onclick=()=>$('#reset-dialog').showModal())
$('#confirm-reset').onclick=async()=>{
  if(busy)return
  busy=true
  try{
    const response=await api('reset')
    rows=response.rows
    selected=rows[0].id
    preview='team'
    $('#search').value='';$('#filter').value=''
    $('#leads').scrollTop=0
    changeSlide(0);render()
    notify('Demo restored to four sample enquiries.')
  }catch{notify('Reset failed. Please try again.')}
  finally{busy=false;$('#reset-dialog').close()}
}
showHint()
async function init(){
  try{
    rows=(await api()).rows
    selected=rows[0]?.id
    render()
  }catch{notify('Unable to load the local inbox. Reload to try again.')}
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('dialog[open]')||$('.menu').getAttribute('aria-expanded')==='true')return
  if(window.parent!==window) window.parent.postMessage('portfolio.dismiss',location.origin)
},true)
init()
})()
