'use strict'
// The API and the portable demo intentionally share one set of business rules.
const LeadFlow = (() => {
  const team = Object.freeze({
    'Full garden design': 'Amelia Grant',
    'Planting design': 'Henry Lin',
    'Garden consultation': 'Maya Patel'
  })
  const budgets = ['Under $10k', '$10k – $30k', '$30k – $75k', '$75k+', 'Undecided']
  const statuses = ['New','Contacted','Booked']
  const fields = ['name','email','service','budget','notes']
  const sample = {name:'Olivia Bennett', email:'olivia.bennett@example.com', service:'Full garden design', budget:'$30k – $75k',
    notes:'We’re renovating in Kew and would love a shaded dining area, native planting and a safe path around our pool.'}
  function validate(data) {
    const lead = {}
    for (const k of fields) lead[k] = (typeof data?.[k] === 'string' ? data[k] : '').trim()
    lead.name = lead.name.replace(/\s+/g,' ')
    lead.email = lead.email.toLowerCase()
    const issue = (field,error) => ({field,error})
    if (lead.name.length < 2 || lead.name.length > 80 || !/\p{L}/u.test(lead.name)) return issue('name','Please enter your name (2–80 characters).')
    if (lead.email.length > 160 || !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(lead.email)) return issue('email','Please enter a valid email address.')
    if (!Object.hasOwn(team,lead.service)) return issue('service','Choose a project type.')
    if (!budgets.includes(lead.budget)) return issue('budget','Choose a budget or select Undecided.')
    if (lead.notes.length > 650) return issue('notes','Please keep your description under 650 characters.')
    return {lead}
  }
  function seed(now=Date.now()) {
    return [
      ['Sophie Ellis','sophie',1,1,0,12,'We’d like to keep the stone wall in our Carlton courtyard and add shade-tolerant plants along the boundary.'],
      ['Jack Wilson','jack',2,4,1,82,'Could we arrange a site visit in Brighton to talk about the layout before we renovate?'],
      ['Isla Chen','isla',0,3,2,1590,'We’re building a family home in Malvern. We’d like the garden and new extension to feel like one space.'],
      ['Noah Brooks','noah',1,0,1,2820,'Looking for a low-maintenance planting plan for a sunny front garden in Toorak.']
    ].map(([name,mail,s,b,stage,ago,notes],i)=>{
      const service = Object.keys(team)[s]
      const created = now - ago*60_000
      return {id:i+1,name,email:mail+'@example.com',service,budget:budgets[b],owner:team[service],status:statuses[stage],created,updated:created,notes}
    })
  }
  function apply(rows,action,data={},now=Date.now()) {
    if (action==='reset') return {rows:seed(now),result:'reset'}
    if (action==='status') {
      if (!statuses.includes(data?.status) || !rows.some(r=>r.id===data.id)) return {error:'Choose a valid enquiry and status.'}
      return {rows:rows.map(r=>r.id===data.id ? {...r,status:data.status,statusAt:now} : r),id:data.id,result:'status'}
    }
    if (action!=='enquire') return {error:'Unknown action.'}
    const check = validate(data)
    if (check.error) return check
    const lead = check.lead
    const match = rows.find(r=>r.email===lead.email)
    if (match && fields.every(k=>match[k]===lead[k])) return {id:match.id,result:'duplicate',rows}
    const id = match?.id ?? rows.reduce((n,r)=>Math.max(n,r.id),0)+1
    const record = {...lead,id,created:match?.created ?? now,updated:now,status:'New',owner:team[lead.service]}
    return {rows:[record,...rows.filter(r=>r.id!==id)],id,result:match?'updated':'created'}
  }
  function messages(r) {
    return {
      title:(r.updated===r.created?'New':'Updated')+' enquiry from '+r.name,
      alert:r.service+' · '+r.budget+' AUD\n'+r.email+'\nAssigned to '+r.owner+'. Please follow up within one business day.',
      subject:'We’ve received your garden enquiry',
      receipt:'Hi '+r.name.split(' ')[0]+',\n\nThanks for getting in touch about '+r.service.toLowerCase()+'. '+r.owner+' will follow up within one business day to discuss your garden and the next steps.\n\nAlder & Row'
    }
  }
  function csv(rows) {
    const cell = input => {
      let value = String(input)
      if (/^\s*[=+\-@\t\r]/.test(value)) value = "'"+value
      return '"'+value.replace(/"/g,'""')+'"'
    }
    return '\uFEFF'+[['Name','Email','Service','Budget (AUD)','Assigned designer','Status','Last enquiry (UTC)','Notes'],
      ...rows.map(r=>[r.name,r.email,r.service,r.budget,r.owner,r.status,new Date(r.updated).toISOString(),r.notes])]
      .map(line=>line.map(cell).join(',')).join('\r\n')
  }
  return {statuses,sample,validate,apply,seed,messages,csv}
})()
if (typeof module === 'object' && module.exports) module.exports = LeadFlow
