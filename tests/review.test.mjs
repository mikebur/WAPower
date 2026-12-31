import {test} from 'node:test'
import assert from 'node:assert/strict'
import {docketState,dockets,urls} from '../lib/records.ts'
import {contacts,impactLabels,includesOutageDetails,draft,emptyProfile,energySources,mailLink,subjectLine,publicSources,outageDetails,outageNote,personalTone,editOutageText,outageText,updateOutageChoices} from '../lib/messages.ts'
import {senderForDrafts} from '../lib/client-lookup.ts'

const now=new Date('2026-12-27T19:00:00Z')
const sender={...emptyProfile,name:'Taylor Example',street:'15670 NE 85th St',city:'Redmond',zip:'98052',service:'electric'}
const match={city:'Redmond',county:'King',council:6,ld:48,legislators:[]}
const outside={county:'Spokane',city:'Spokane',ld:3,legislators:[]}

test('public comments require a verified, unexpired window and a decision date alone never implies an order',()=>{
  const rate=dockets[0]
  assert.equal(docketState(rate,now).kind,'closed')
  assert.equal(docketState(dockets[1],now).kind,'verify')
  assert.equal(contacts(0,null,now)[0].email,'Consumer@utc.wa.gov')
  assert.equal(contacts(1,null,now)[0].email,'Records@utc.wa.gov')
  // Invented notice for the clock boundary test only.
  const record={...rate,window:{start:'2026-12-28T09:00:00-08:00',end:'2026-12-29T17:00:00-08:00',notice:urls.rates}}
  assert.notEqual(docketState(record,now).kind,'open')
  assert.equal(docketState(record,new Date('2026-12-30T00:59:59Z')).kind,'open')
  assert.notEqual(docketState(record,new Date('2026-12-30T01:00:00Z')).kind,'open')
  assert.notEqual(docketState({...record,review:'2026-12-28'},new Date('2026-12-29T00:00:00Z')).kind,'open')
  const scheduled=new Date('2027-01-27T08:00:00Z')
  assert.equal(docketState(rate,scheduled).kind,'check')
  assert.doesNotMatch(draft(0,0,sender,match,false,true,scheduled),/13\.5%|order in UE/)
  const issued={...rate,final:{date:'2027-01-28',url:urls.orders}}
  assert.equal(docketState(issued,scheduled).kind,'check')
  assert.equal(docketState(issued,new Date('2027-01-28T08:00:00Z')).kind,'final')
})

test('PSE direct action supports a signed regional request and a full local plan with both optional sections',()=>{
  const [to]=contacts(4,null,now)
  assert.equal(to.email,'Major.Projects@pse.com')
  assert.equal(to.url,urls.projects)
  assert.equal(contacts(4,null,new Date('2027-03-27T08:00:00Z'))[0].email,'')
  const regional=draft(4,0,{...emptyProfile,name:sender.name},null,false,true,now)
  assert.match(regional,/statewide infrastructure plan/)
  assert.doesNotMatch(regional,/my circuit|clean energy|my area/)
  const body=draft(4,1,sender,match,true,true,now)
  for(const term of [sender.street,'lines that serve my address in Redmond','automatic outage credits',energySources.refund,energySources.spending,publicSources.report])assert.ok(body.includes(term))
  const subject=subjectLine(4,1,sender,match,true,'',0,true,now)
  const link=new URL(mailLink(to.email,subject.full,body).href)
  assert.equal(link.pathname,to.email)
  assert.equal(link.searchParams.get('body').replaceAll('\r',''),body)
  assert.equal(link.searchParams.get('subject'),subject.full)
  const limited=senderForDrafts(sender,false)
  assert.doesNotMatch(draft(4,0,limited,match,false,false,now),/15670|98052|outage credits|clean energy/)
  const policy=draft(1,1,sender,match,false,false,now)
  assert.match(policy,/infrastructure upgrades/)
  assert.doesNotMatch(policy,/15670|Great Britain|outage credits|Ofgem/)
})

test('all five letters tie higher returns to reliability and give the recipient a specific role even without optional sections',()=>{
  const asks=[
    /commission verifies.*targets.*deadline for PSE to make repairs/,
    /annual targets.*each circuit.*confirms it met both targets.*publish a repair schedule/,
    /sponsor a bill.*regulated utility met both targets.*public repair schedule/s,
    /urge the UTC.*utilities it regulates.*public meeting/,
    /UTC verifies.*rates team.*responsible for the repairs/
  ]
  for(const [i,ask] of asks.entries()){
    const body=draft(i,0,sender,match,false,false,now)
    const opening=body.split('\n\n').slice(1,3).join('\n')
    assert.match(opening,ask)
    assert.match(opening,/fewer and shorter outages/)
    assert.match(opening,/higher return for .*shareholders only (?:if|when|after)/)
    assert.match(opening,/lower (?:that |a |its )?return|earn less/)
    assert.match(body.split('\n\n').find(s=>s.includes('Commission penalties')),/shareholders/)
    assert.doesNotMatch(body,/automatic outage credits|clean energy|Ofgem/)
    assert.ok(subjectLine(i,0,sender,match,false,'',0,false,now).options.some(s=>/return|profits/.test(s)))
  }
})

test('reliability proposals keep the personal opening, separate gas targets and survive the evidence review date',()=>{
  const future=new Date('2027-05-01T18:00:00Z')
  const personal=draft(4,personalTone,{...sender,hours:'12',impacts:[3]},null,true,true,future)
  assert.equal(personal.split('\n\n')[1],'I went 12 hours without power and paid for a hotel.')
  assert.match(personal,/statewide infrastructure plan/)
  assert.match(personal,/fewer and shorter outages.*lower return/)
  assert.doesNotMatch(personal,/178 minutes|13\.5%/)
  for(const i of [0,4]){
    const gas=draft(i,1,{...sender,service:'gas'},match,false,false,now)
    assert.match(gas,/higher return.*safety targets.*service interruptions.*lower .*return/)
    assert.doesNotMatch(gas,/fewer and shorter outages|178 minutes/)
  }
})

test('unconfirmed, inconsistent and outside locations do not imply that PSE owns local lines',()=>{
  const unknown=draft(4,0,{...sender,service:'unknown'},match,false,true,now)
  assert.match(unknown,/confirm whether PSE supplies electricity/)
  assert.doesNotMatch(unknown,/lines that serve my|178 minutes/)
  const out=draft(3,1,{...emptyProfile,name:sender.name},outside,false,true,now)
  assert.match(out,/electric utility serving Spokane/)
  assert.doesNotMatch(out,/PSE|178 minutes|19004/)
  const mismatch=draft(4,0,{...emptyProfile,name:sender.name,service:'both'},outside,false,true,now)
  assert.doesNotMatch(mismatch,/my circuit|lines that serve my|178 minutes/)
  assert.match(mismatch,/public infrastructure plan/)
})

test('personal notes lead with the sender’s words and keep private details out of suggested subjects',()=>{
  const note='I lost power for 18 hours. I took my laptop to the library to finish a report.'
  const p={...sender,hours:'18',story:note}
  const text=draft(4,2,p,match,false,true,now)
  assert.equal(text.split('\n\n')[1],note)
  assert.equal(text.match(/18 hours/g).length,1)
  assert.equal(text.split(sender.street).length,2)
  assert.ok(text.indexOf(sender.street)>text.indexOf('Thank you,'))
  assert.ok(includesOutageDetails(p,text,''))
  assert.ok(includesOutageDetails(p,'',subjectLine(4,2,p,match,false,'',0,true,now).full))
  assert.ok(!includesOutageDetails(p,'Thank you,','Routine question'))
  assert.doesNotMatch(subjectLine(4,2,p,match,false,'',0,true,now).full,/library|laptop|15670|Sam Example/)
  assert.doesNotMatch(draft(4,2,sender,match,false,true,now),/I went .* without power|food spoiled|hotel|generator|medical need|I live in /)
  const limited=draft(2,2,p,match,false,false,now)
  assert.ok(limited.includes(note))
  assert.doesNotMatch(limited,/automatic outage credits|Ofgem|refund/)
})

test('personal impact accepts any one usable outage detail and keeps the lookup address private',()=>{
  const redacted=senderForDrafts(sender,false)
  for(const hours of ['','0','-2','100001']){
    assert.equal(outageNote({...sender,hours,story:'  '}),'')
  }
  for(const detail of [{hours:'1.5'},{story:'We ate dinner by flashlight.'},{impacts:[3]}]){
    const fields=outageDetails({...sender,...detail})
    assert.deepEqual(Object.keys(fields).sort(),['hours','impacts','story','unit'])
    assert.ok(outageNote(fields))
    const body=draft(4,personalTone,{...redacted,...fields},match,false,true,now)
    assert.equal(body.split('\n\n')[1],outageNote(fields))
    assert.ok(!body.includes(sender.street))
  }
})

test('personal impact keeps a selected or edited subject when outage details add a first choice',()=>{
  const before=subjectLine(4,personalTone,sender,match,false,undefined,1,true,now)
  const updated={...sender,hours:'14'}
  const after=subjectLine(4,personalTone,updated,match,false,'My request',before.suggestion,true,now)
  assert.match(after.options[0],/14 hours/)
  assert.equal(after.suggestion,before.suggestion)
  assert.ok(after.full.endsWith('My request'))
  const cleared=subjectLine(4,personalTone,sender,match,false,'14 hours in my area',after.options[0],true,now)
  assert.doesNotMatch(cleared.full,/14 hours/)
})

test('impact wording follows selections and appears in the draft exactly once',()=>{
  let fields=outageDetails(sender)
  fields=updateOutageChoices(fields,{impacts:[3]})
  assert.equal(outageText(fields),'I paid for a hotel.')
  fields=updateOutageChoices(fields,{hours:'1',unit:'days'})
  assert.equal(outageText(fields),'I went 1 day without power and paid for a hotel.')
  fields=updateOutageChoices(fields,{impacts:[3,0]})
  assert.equal(outageText(fields),'I went 1 day without power. Some of my food spoiled, and I paid for a hotel.')
  const body=draft(4,personalTone,{...sender,...fields},match,false,true,now)
  assert.equal(body.split('\n\n')[1],outageText(fields))
  assert.equal(body.split('paid for a hotel').length,2)
  fields=updateOutageChoices(fields,{impacts:[0],hours:''})
  assert.equal(outageText(fields),'Some of my food spoiled.')
  assert.equal(outageText(updateOutageChoices(fields,{impacts:[]})),'')
})

test('impact wording preserves original notes, appended words and rewritten suggestions',()=>{
  const note='We stayed with friends.'
  let fields=editOutageText(outageDetails(sender),note)
  fields=updateOutageChoices(fields,{impacts:[2]})
  assert.equal(outageText(fields),'I had extra costs for a generator. '+note)
  fields=editOutageText(fields,outageText(fields)+' I missed work.')
  fields=updateOutageChoices(fields,{impacts:[3]})
  assert.equal(outageText(fields),'I paid for a hotel. '+note+' I missed work.')
  fields=updateOutageChoices(fields,{impacts:[]})
  assert.equal(outageText(fields),note+' I missed work.')
  fields=updateOutageChoices(fields,{impacts:[3]})
  const rewrite='I paid for two nights at the hotel.'
  fields=editOutageText(fields,rewrite)
  fields=updateOutageChoices(fields,{impacts:[3,0]})
  const profile={...sender,...fields}
  assert.equal(outageText(outageDetails(profile)),'Some of my food spoiled. '+rewrite)
  const text=draft(3,personalTone,profile,match,false,true,now)
  assert.equal(text.split('\n\n')[1],outageText(fields))
  assert.doesNotMatch(text,/I paid for a hotel\./)
  assert.ok(includesOutageDetails(profile,text,''))
  assert.doesNotMatch(subjectLine(3,personalTone,profile,match,false,undefined,0,true,now).full,/hotel|spoiled/)
})

test('separate impact choices describe only what the sender selected',()=>{
  const p={...sender,hours:'1',unit:'days',impacts:['Hotel costs','Heating concern'].map(x=>impactLabels.indexOf(x))}
  const single={...p,impacts:[impactLabels.indexOf('Hotel costs')],story:'I took my laptop to the library to finish a report.'}
  assert.equal(draft(4,2,single,match,false,true,now).split('\n\n')[1],'I went 1 day without power and paid for a hotel. '+single.story)
  const text=draft(3,2,p,match,false,false,now)
  assert.match(text,/1 day without power/)
  assert.match(text,/paid for a hotel/)
  assert.match(text,/keeping my home warm/)
  assert.doesNotMatch(text,/generator|medical|food spoiled|my work/)
  assert.ok(includesOutageDetails({...p,hours:''},text,''))
  assert.doesNotMatch(draft(0,2,p,match,false,false,now),/15670/)
})

test('each office keeps its own fallback and stale or unverified contacts cannot prefill mail',()=>{
  const [county,city]=contacts(3,outside,now)
  assert.equal(county.email,'')
  assert.equal(new URL(county.url).hostname,'www.spokanecounty.gov')
  assert.equal(city.email,'citycouncil2@spokanecity.org')
  const other=contacts(3,{county:'Yakima',city:'Yakima'},now)
  assert.deepEqual(other.map(c=>c.url),[urls.counties,urls.cities])
  assert.ok(other.every(c=>!c.email))
  assert.ok(contacts(3,match,new Date('2027-01-11T08:00:00Z')).every(c=>!c.email))
  assert.equal(contacts(2,match,now)[0].url,urls.districts)
})

test('UTC guidance is separate from the reporting notice and optional proposals',()=>{
  const afterReply=new Date('2026-12-31T19:00:00Z')
  for(const i of [0,1,2,3,4]){
    const body=draft(i,1,sender,match,false,false,afterReply)
    assert.match(body,/UTC staff confirmed.*cannot pass Commission penalties on to customers through rates/)
    assert.match(body,/April 2027.*ten circuits with the most outages.*ten with the longest outages.*with and without major event days/)
    assert.match(body,/SAIDI.*SAIFI.*past five.*planned outages.*public safety power shutoffs/)
    assert.ok(body.includes('WAPower summary)\n'+urls.staffSummary))
    assert.ok(body.includes('U-210590, pp. 1–2)\n'+urls.metrics))
    assert.equal(new URL(urls.metrics).searchParams.get('docID'),'670')
    assert.doesNotMatch(body,/automatic outage credits|clean energy|regulatory fines|U-215090|@gmail\.|@hotmail\./i)
    assert.doesNotMatch(subjectLine(i,0,sender,match).options.join(' '),/who pays.*fines|keep utility fines/i)
    if(i===1)assert.match(body,/alongside the annual reliability reports under WAC 480-100-398/)
    if(i===3)assert.match(body,/ask our provider to share comparable local figures/)
  }
  for(const i of [0,4]){
    const gas=draft(i,1,{...sender,service:'gas'},match,false,false,afterReply)
    assert.ok(gas.includes(urls.staffSummary))
    assert.ok(!gas.includes(urls.metrics))
    assert.doesNotMatch(gas,/SAIDI|SAIFI|ten circuits|480-100-398/)
  }
})
