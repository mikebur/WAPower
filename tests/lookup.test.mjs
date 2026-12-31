import assert from 'node:assert/strict'
import {test} from 'node:test'
import {addressReady,findOfficials,lookupAddress,senderForDrafts,suggestStreet} from '../lib/client-lookup.ts'
import {suggestRequest} from '../lib/suggestions.ts'
import {lookupRequest,mapLookupRequest,parseRoster,readCensus} from '../lib/lookup.ts'
import {draft as generateDraft,contacts as resolveContacts,emptyProfile,mailLink,toolShare,subjectLine as generateSubject,topics,energySources,publicSources,serviceCounties,municipalities,serviceNote} from '../lib/messages.ts'
import {urls} from '../lib/records.ts'
import serving from '../data/previous.json' with {type:'json'}
import districts from '../data/districts.json' with {type:'json'}
import cities from '../data/cities.json' with {type:'json'}
import counties from '../data/counties.json' with {type:'json'}
import sampleAreas from '../data/review-samples.json' with {type:'json'}
import king from '../data/king.json' with {type:'json'}

const samples = [
  {street:'15670 NE 85th St',city:'Redmond',zip:'98052'},
  {street:'7040 208th Ave NE',city:'Redmond',zip:'98053'}
]
function post(data){
  return new Request('https://example.org/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
}
function fixture(incorporated){
  const geographies={'Counties':[{STATE:'53',NAME:'King County'}],'2026 State Legislative Districts - Upper':[{SLDU:incorporated?'048':'045'}],'2026 State Legislative Districts - Lower':[{SLDL:incorporated?'048':'045'}]}
  if(incorporated)geographies['Incorporated Places']=[{NAME:'Redmond city'}]
  else geographies['Census Designated Places']=[{NAME:'Union Hill-Novelty Hill CDP'}]
  return {result:{addressMatches:[{addressComponents:{state:'WA'},coordinates:incorporated?{x:-122.13140958844,y:47.678634408348}:{x:-122.062660606913,y:47.668609066466},geographies}]}}
}
test('map lookup only geocodes, counts valid submissions and needs no legislative data',async()=>{
  const response=fixture(true)
  const matches=response.result.addressMatches
  matches[0].geographies={Counties:matches[0].geographies.Counties}
  const hosts=[]
  let count=0
  const submit=value=>mapLookupRequest(post(value),async url=>{
    hosts.push(new URL(url).hostname)
    return Response.json(response)
  },async()=>{count++})
  const result=await submit(samples[0])
  assert.equal(result.status,200)
  assert.equal(result.headers.get('cache-control'),'private, no-store')
  assert.deepEqual(await result.json(),{county:'King',point:{lat:47.678634408348,lng:-122.13140958844}})
  assert.equal((await submit({...samples[0],zip:'12345'})).status,400)
  assert.equal(count,1)
  matches.push(matches[0])
  assert.equal((await submit(samples[0])).status,422)
  assert.equal(count,2)
  assert.deepEqual(hosts,['geocoding.geo.census.gov','geocoding.geo.census.gov'])
})
const asOf=new Date('2026-12-27T18:00:00Z')
// Reproduce these dated contact, filing and claim fixtures independent of the machine clock.
const draft=(i,tone,p,m,energy,credits)=>generateDraft(i,tone,p,m,energy,credits,asOf)
const contacts=(i,m)=>resolveContacts(i,m,asOf)
const subjectLine=(i,tone,p,m,energy,custom,choice,credits)=>generateSubject(i,tone,p,m,energy,custom,choice,credits,asOf)
const active=[...serving[45],...serving[48]]
const seatHTML=active.map((m,i)=>'<tr data-id="member-'+(i+1)+'" data-chamber="'+(m.chamber==='Senator'?'Senate':'House of Representatives')+'" data-district="'+m.district+'"></tr>').join('')
const xml='<ArrayOfMember xmlns="http://WSLWebServices.leg.wa.gov/">'+active.map((m,i)=>'<Member><Id>'+(i+1)+'</Id><Party>'+m.party+'</Party><Agency>'+(m.chamber==='Senator'?'Senate':'House')+'</Agency><District>'+m.district+'</District><Phone>'+m.phone+'</Phone><Email>'+m.email+'</Email><FirstName>'+m.name.split(' ')[0]+'</FirstName><LastName>'+m.last+'</LastName></Member>').join('')+'</ArrayOfMember>'
const calls=[]
async function stub(req){
  const url=new URL(req)
  calls.push(url)
  if(url.hostname==='geocoding.geo.census.gov')return Response.json(fixture(url.searchParams.get('address').includes('98052')))
  if(url.hostname==='gismaps.kingcounty.gov')return Response.json({features:[{attributes:{KCCDST:url.searchParams.get('geometry').startsWith('-122.131')?'6':'3'}}]})
  if(url.hostname==='leg.wa.gov')return new Response(seatHTML)
  if(url.hostname==='wslwebservices.leg.wa.gov')return new Response(url.searchParams.get('biennium')==='2025-26'?xml:'<ArrayOfMember/>')
  throw Error('Unexpected host')
}
test('49 complete district delegations and all city and county contact groups',()=>{
  assert.equal(Object.keys(districts).length,49)
  for(const [ld,members] of Object.entries(districts)){
    assert.equal(members.length,3)
    assert.equal(members.filter(m=>m.chamber==='Senator').length,1)
    for(const m of members){
      assert.equal(m.district,+ld)
      assert.ok(m.email.endsWith('@leg.wa.gov'))
      assert.ok(['app.leg.wa.gov','leg.wa.gov'].includes(new URL(m.url).hostname))
      if(m.phone)assert.match(m.phone,/^360-786-\d{4}$/)
    }
  }
  assert.equal(new Set(Object.values(districts).flat().map(m=>m.email)).size,147)
  assert.equal(king.length,9)
  assert.equal(Object.keys(cities).length,48)
  assert.equal(Object.keys(counties).length,9)
  for(const c of [...king,...Object.values(cities),...Object.values(counties)]){
    assert.ok(c.email.split(',').every(a=>/^\S+@\S+\.\w+$/.test(a)))
    assert.equal(new URL(c.url).protocol,'https:')
  }
})
test('XML extraction with Agency and a missing phone',()=>{
  assert.equal(parseRoster(xml).length,6)
  assert.equal(parseRoster(xml)[0].chamber,'Senator')
  assert.deepEqual(parseRoster('<error>bad period</error>'),[])
})
test('city versus unincorporated county with mocked Census, legislature and King County responses',async()=>{
  for(const [index,s] of samples.entries()){
    const result=await lookupRequest(post({...s,name:'Never sent',story:'Never sent'}),stub,asOf)
    assert.equal(result.status,200)
    assert.equal(result.headers.get('Cache-Control'),'private, no-store')
    const match=await result.json()
    assert.equal(match.city,index?'':'Redmond')
    assert.equal(match.council,index?3:6)
    assert.equal(match.ld,index?45:48)
    assert.equal(match.roster,'2025-26')
    assert.equal(match.rosterStatus,'current')
    assert.equal(match.legislators.length,3)
    const residents=contacts(3,match)
    assert.equal(residents.length,index?1:2)
    assert.equal(residents[0].name,index?'Sarah Perry':'Claudia Balducci')
    if(!index)assert.equal(residents[1].email,'council@redmond.gov')
    assert.equal(JSON.stringify(match).includes(s.street),false)
    for(const i of topics.keys())for(const tone of [0,1,2]){
      const msg=draft(i,tone,{...emptyProfile,...s,name:'A. Resident',hours:'45',unit:'hours',impacts:[0,1],story:'We lost heat.'},match)
      for(const part of ['A. Resident','45 hours','food spoiled','trouble getting my work done','We lost heat.'])assert.ok(msg.includes(part))
      if(i===2)assert.match(msg,index?/Senator Dhingra, Representative Goodman, and Representative Springer/:/Senator Slatter, Representative Salahuddin, and Representative Walen/)
      const title=subjectLine(i,tone,{...emptyProfile,hours:'45'},match).full
      const link=mailLink(contacts(i,match).map(m=>m.email).join(', '),title,msg)
      assert.equal(new URL(link.href).searchParams.get('subject'),title)
      assert.equal(new URL(link.href).searchParams.get('body').replaceAll('\r',''),msg)
    }
  }
  assert.equal(calls.filter(c=>c.hostname.startsWith('wsl')).length,1)
  assert.ok(calls.every(u=>!u.href.includes('Never')))
  const arc=calls.find(c=>c.hostname.startsWith('gismaps')).searchParams
  assert.equal(arc.get('geometry'),'-122.13140958844,47.678634408348')
  assert.equal(arc.get('inSR'),'4326')
})
test('invalid, ambiguous and failed address service responses',async()=>{
  const timeout=async()=>{throw new DOMException('Timeout','AbortError')}
  assert.equal((await lookupRequest(post({street:'test',zip:'00000',city:'Redmond'}),timeout)).status,400)
  const failed=await lookupRequest(post(samples[0]),timeout)
  assert.equal(failed.status,503)
  assert.match((await failed.json()).error,/internet connection/)
  assert.equal((await lookupRequest(post(samples[0]),async()=>Response.json({result:{addressMatches:[]}}))).status,422)
  const raw=fixture(false)
  raw.result.addressMatches.push(raw.result.addressMatches[0])
  assert.equal(readCensus(JSON.stringify(raw)),null)
  const missing=await (await lookupRequest(post(samples[1]),async url=>url.includes('gismaps')?timeout():stub(url),asOf)).json()
  assert.equal(missing.council,null)
  assert.equal(missing.legislators.length,3)
})
test('a district cannot replace an address and the message retains its full length',async()=>{
  const response=await lookupRequest(post({manual:true,ld:33,county:'King',city:'Example Town',council:6}),stub)
  assert.equal(response.status,400)
  const long=mailLink('comments@utc.wa.gov','Test #1','£'.repeat(1500))
  assert.equal(new URL(long.href).searchParams.get('body'),'£'.repeat(1500))
})

test('unavailable live legislature data keeps local matches and never guesses recipients',async()=>{
  const response=await lookupRequest(post(samples[1]),async url=>{
    if(url.includes('leg.wa.gov'))throw Error('timeout')
    return stub(url)
  },asOf)
  const data=await response.json()
  assert.equal(data.rosterStatus,'verify')
  assert.deepEqual(data.legislators,[])
  assert.equal(contacts(3,data).length,1)
})

test('sender name and source links for personal drafts and optional clean energy context',()=>{
  const profile={...emptyProfile,name:'Renée Lee',phone:'555-0100',replyEmail:'review@example.org',mailing:'PO Box 123, Redmond, WA 98052'}
  const r=publicSources
  assert.equal(topics.length,5)
  for(const i of topics.keys())for(const tone of [0,1,2]){
    assert.equal(draft(i,tone,emptyProfile,null),'')
    assert.equal(draft(i,tone,{...profile,name:'   '},null,true),'')
    const plain=draft(i,tone,profile,null)
    assert.equal(plain,draft(i,tone,profile,null,false))
    assert.doesNotMatch(plain,/clean energy|allowance|SEF-1T|carbon|UE-260896|141CEI/i)
    assert.match(plain,/UTC staff confirmed that utilities cannot pass Commission penalties on to customers through rates/)
    assert.match(plain,/automatic.*credits/i)
    assert.ok(plain.split('\n').includes(profile.name))
    for(const field of [profile.mailing,profile.replyEmail,profile.phone])assert.equal(plain.includes(field),i<2)
    const britain=[r.ofgem,r.shareholders,r.funding,r.incentives]
    const paragraphs=plain.split('\n\n')
    const fine=paragraphs.find(x=>x.includes('Commission penalties'))
    assert.match(fine,/shareholders/i)
    assert.doesNotMatch(fine,/infrastructure|grid project|grid upgrade/i)
    assert.ok(paragraphs.some(x=>/infrastructure|repair schedules?|lines need work|schedule for (?:gas |maintenance)|plan for reducing outages/i.test(x)))
    if(i===1||i===2){
      assert.match(plain,/shareholders.*fund/i)
      assert.match(plain,/reliability targets|network earnings/)
      assert.equal(plain.includes('Northern Powergrid'),tone===1)
    }
    const utcSources=[urls.staffSummary,urls.metrics]
    const shared=[
      [urls.rates,...utcSources,urls.law,r.proposal,...(tone===1?[r.ag]:[]),r.report,r.results],
      [urls.pbr,...utcSources,urls.law,r.report,r.tariff+'#page=1',...britain],
      [...utcSources,urls.law,r.report,r.tariff+'#page=1',...britain],
      utcSources, // No specific local provider or ordinance is assumed.
      [...utcSources,urls.projects]
    ][i]
    assert.deepEqual(plain.match(/https:\/\/\S+/g)??[],shared)
    const expanded=draft(i,tone,profile,null,true)
    assert.match(expanded,/clean energy tracker/)
    assert.match(expanded,/\$9 million/)
    const {refund,spending,billShare,quarterly,adjustment}=energySources
    const expected=tone===1
      ? [[refund,spending,billShare,quarterly,adjustment],[refund,spending],[refund,spending,quarterly],[refund,adjustment],[refund,spending]]
      : [[refund,spending],[refund],[refund,spending],[refund],[refund]]
    assert.deepEqual(expanded.match(/https:\/\/\S+/g),[...shared,...expected[i]])
    assert.ok(expanded.indexOf('PSE sources')>expanded.indexOf('Thank you,'))
    for(const msg of [plain,expanded]){
      const subject=subjectLine(i,tone,profile,null,msg===expanded).full
      const link=mailLink('review@example.org',subject,msg)
      const params=new URL(link.href).searchParams
      assert.equal(params.get('subject'),subject)
      assert.equal(params.get('body')?.replaceAll('\r',''),msg)
    }
  }
})

test('PSE areas include each service county, shared municipalities and county-only locations',()=>{
  assert.deepEqual(serviceCounties,['Island','King','Kitsap','Kittitas','Lewis','Pierce','Skagit','Snohomish','Thurston','Whatcom'])
  assert.equal(new Set(serviceCounties.flatMap(municipalities)).size,121)
  assert.deepEqual([...new Set(sampleAreas.map(a=>a.county))],serviceCounties)
  assert.ok(municipalities('Pierce').includes('Milton')&&municipalities('King').includes('Milton'))
  assert.ok(municipalities('Snohomish').includes('Bothell')&&municipalities('King').includes('Bothell'))
  const a={...sampleAreas.find(a=>a.county==='Island'),legislators:districts[10]}
  assert.equal(contacts(3,a)[1].name,'Coupeville Town Council')
  assert.equal(contacts(3,{...a,city:''}).length,1)
  const fallback=contacts(3,{...a,city:'Langley'})[1]
  assert.match(fallback.url,/langleywa.org/)
  assert.equal(fallback.email,'')
  const gas={...sampleAreas.find(a=>a.county==='Snohomish'),legislators:districts[38]}
  assert.match(serviceNote(gas.county),/natural gas/)
  assert.equal(contacts(3,gas)[1].email,'council@everettwa.gov')
  const p={...emptyProfile,name:'Test Resident',service:'gas'}
  assert.match(draft(0,0,p,gas),/natural gas rate increases of 13.9%/)
  assert.doesNotMatch(draft(0,0,p,gas),/clean energy|SEF-1T/)
  const gasDetail=draft(0,1,p,gas,true)
  assert.ok(gasDetail.includes(energySources.quarterly))
  assert.ok(gasDetail.includes(publicSources.proposal))
  assert.ok(!gasDetail.includes(energySources.adjustment))
  assert.ok(!gasDetail.includes(energySources.billShare))
  const gasPlan=draft(4,0,p,gas)
  assert.match(gasPlan,/gas infrastructure/i)
  assert.match(gasPlan,/local electric utility/i)
  assert.ok(gasPlan.includes(urls.projects))
  assert.doesNotMatch(gasPlan,/electric circuit serving my area|178 outage minutes/)
  assert.doesNotMatch(draft(3,1,p,gas),/King County|19004/)
})
test('non-King address uses Census geography without requesting a King district',async()=>{
  const fresh=await import('../lib/lookup.ts?sample=mountVernon')
  const s=sampleAreas.find(a=>a.county==='Skagit')
  const hosts=[]
  const result=await fresh.lookupRequest(post(s),async url=>{
    hosts.push(new URL(url).hostname)
    if(!url.includes('geocoding.geo.census.gov'))throw Error('offline')
    const row=fixture(true)
    const hit=row.result.addressMatches[0]
    hit.coordinates={x:-122.337717197517,y:48.417462773651}
    hit.geographies.Counties[0].NAME='Skagit County'
    hit.geographies['Incorporated Places'][0].NAME='Mount Vernon city'
    hit.geographies['2026 State Legislative Districts - Upper'][0].SLDU='010'
    hit.geographies['2026 State Legislative Districts - Lower'][0].SLDL='010'
    return Response.json(row)
  },asOf)
  const m=await result.json()
  assert.equal(m.council,null)
  assert.equal(m.ld,10)
  assert.equal(m.rosterStatus,'verify')
  assert.equal(m.legislators.length,0)
  assert.ok(!hosts.includes('gismaps.kingcounty.gov'))
  assert.deepEqual(contacts(3,m).map(c=>c.email),['commissioners@skagitcountywa.gov','council@mountvernonwa.gov'])
})

test('mail handoff preserves long edited drafts and filing URLs, including query strings and fragments',()=>{
  const p={...emptyProfile,name:'Taylor O’Neil',story:'Charging costs rose 25% & food spoiled. £35 + tax. 💡'}
  const subject=subjectLine(0,1,p,null,true,'Costs & refunds #2 + rate review').full
  const body=draft(0,1,p,null,true)+'\n\nEdited last line #1'
  const {href}=mailLink('one@example.org, two@example.org',subject,body)
  const url=new URL(href)
  assert.ok(href.length>1900)
  assert.equal(url.pathname,'one@example.org,two@example.org')
  assert.equal(url.hash,'')
  assert.deepEqual([...url.searchParams.keys()],['subject','body'])
  assert.equal(url.searchParams.get('subject'),subject)
  assert.equal(url.searchParams.get('body'),body.replace(/\n/g,'\r\n'))
  assert.ok(body.includes(energySources.refund)&&body.includes(energySources.spending))
  const mixed=new URL(mailLink('one@example.org','A\nB','1\r\n2\r3\n4').href)
  assert.equal(mixed.searchParams.get('subject'),'A B')
  assert.equal(mixed.searchParams.get('body'),'1\r\n2\r\n3\r\n4')
})

test('subject follows the draft and keeps routing information, with private details out',()=>{
  const p={...emptyProfile,name:'Taylor Example',service:'gas',street:'200 Test St',hours:'24',impacts:[3],story:'Details here.'}
  const m={city:'Everett',county:'Snohomish',ld:38}
  const rate=subjectLine(0,0,p,m)
  assert.match(rate.full,/UE-260005 \/ UG-260006.*gas infrastructure.*rates/)
  assert.equal(subjectLine(0,0,p,m).full,rate.full)
  assert.match(subjectLine(0,0,p,m,true).options.join(' '),/refund/)
  assert.match(subjectLine(1,2,p,m).full,/U-210590.*24 hours without power/)
  assert.match(subjectLine(2,0,p,m).full,/District 38.*repair schedule.*utility/)
  assert.match(subjectLine(3,1,p,m).full,/Everett, Snohomish County.*Tree trimming/)
  assert.match(subjectLine(4,0,p,m).full,/PSE infrastructure.*Gas work in my area/)
  assert.equal(subjectLine(0,0,p,m,false,'  My\ncomment  ').full,rate.prefix+' - My comment')
  assert.equal(subjectLine(0,0,p,m,false,'   ').full,rate.full)
  assert.doesNotMatch(subjectLine(3,2,p,m).full,/Taylor|200 Test|medical|Details here/i)
})


test('subject picker offers relevant choices for each recipient and only includes selected details',()=>{
  const m={city:'Mount Vernon',county:'Skagit',ld:10}
  const p={...emptyProfile,name:'Taylor Example',service:'electric',street:'100 Example St',hours:'36',impacts:[3],story:'Sensitive text'}
  const prefixes=['UE-260005 / UG-260006','U-210590','District 10','Mount Vernon, Skagit County','PSE infrastructure']
  const requests=[/what PSE plans to fix/,/fewer and shorter outages/,/repair schedule.*utility/,/local plan to prevent outages/,/serve my area/]
  for(const i of topics.keys()){
    const normal=subjectLine(i,0,emptyProfile,m)
    assert.match(normal.suggestion,requests[i])
    assert.equal(new Set(normal.options).size,normal.options.length)
    assert.ok(normal.options.length>=3)
    assert.doesNotMatch(normal.options.join(' '),/refund|energy costs|without power|my household/i)
    const personal=subjectLine(i,2,p,m,true)
    assert.match(personal.options.join(' '),/refund/i)
    assert.ok(personal.options.some(s=>s.includes('36 hours without power')))
    assert.doesNotMatch(personal.options.join(' '),/Taylor|Example St|Sensitive text|medical|heating/i)
    const alternate=subjectLine(i,2,p,m,true,'',1)
    assert.equal(alternate.suggestion,personal.options[1])
    assert.ok(alternate.full.includes(prefixes[i]))
    assert.ok(alternate.full.endsWith(personal.options[1]))
    const edited=subjectLine(i,2,p,m,true,'My request & questions',1)
    assert.equal(edited.full,personal.prefix+' - My request & questions')
    assert.equal(subjectLine(i,2,p,m,true,'  ',1).full,alternate.full)
    assert.equal(new URL(mailLink('test@example.org',edited.full,'Message').href).searchParams.get('subject'),edited.full)
  }
  assert.match(subjectLine(1,1,p,m).options[0],/reliability targets.*each circuit/)
  assert.match(subjectLine(4,0,p,m).full,/PSE infrastructure.*repair schedule for my neighborhood/)
  assert.match(subjectLine(1,2,{...p,hours:'1',unit:'days'},m).options[0],/1 day without power/)
  assert.match(subjectLine(3,0,p,{...m,city:''}).full,/Unincorporated Skagit County.*local plan/)
  const gas=subjectLine(0,1,{...p,service:'gas'},{county:'Lewis',city:'Chehalis'},true)
  assert.match(gas.options.join(' '),/gas allowance/i)
  assert.doesNotMatch(gas.options.join(' '),/36 hours|increasing electric rates/)
})

test('share options give the same recipient-free invitation without page or sender details',()=>{
  const hosted=toolShare('https://hub.example/drafts/123?name=Example&secret=abc#address')
  assert.equal(hosted.site,'https://hub.example/')
  assert.ok(hosted.text.endsWith(hosted.site))
  assert.doesNotMatch(hosted.text,/drafts|secret|Example|address/)
  const review=toolShare('')
  assert.match(review.text,/\[site link after publication\]/)
  for(const value of ['null','file:///Users/private/example.html','http://127.0.0.1:8080','https://localhost:8888'])assert.deepEqual(toolShare(value),review)
  for(const share of [hosted,review]){
    const email=new URL(share.email),sms=new URL(share.sms)
    assert.equal(email.protocol,'mailto:')
    assert.equal(sms.protocol,'sms:')
    assert.equal(email.pathname,'')
    assert.equal(sms.pathname,'')
    assert.deepEqual([...email.searchParams.keys()],['subject','body'])
    assert.equal(email.searchParams.get('subject'),'WA Power Accountability Action Hub')
    assert.equal(email.searchParams.get('body').replaceAll('\r',''),share.text)
    assert.equal(sms.searchParams.get('body'),share.text)
  }
})

test('privacy: address lookup sends only street, city and ZIP',async()=>{
  const sender={...emptyProfile,...samples[0],name:'Example Resident',mailing:'Private box',phone:'Test phone',replyEmail:'sample@example.org',story:'Private story',hours:'29',impacts:[2]}
  const signal=new AbortController().signal
  const requests=[]
  const capture=async (url,opts)=>{
    requests.push([url,opts])
    return Response.json({error:'Expected test response'},{status:422})
  }
  await findOfficials(sender,signal,capture)
  assert.equal(requests.length,1)
  const [[url,opts]]=requests
  assert.equal(url,'/api/lookup')
  assert.equal(opts.method,'POST')
  assert.deepEqual(JSON.parse(opts.body),samples[0])
  assert.doesNotMatch(JSON.stringify(opts),/Private|Example Resident|sample@example|Test phone/)
})

test('typed address finds the state and local email contacts without a district selection',async()=>{
  const p={...emptyProfile,name:'Taylor Example',street:' 15990 NE  85th St, Apt #3 ',city:' Redmond ',zip:'98052-1234',story:'Private story'}
  assert.ok(addressReady(p))
  assert.ok(!addressReady({...p,zip:'9812'}))
  assert.ok(!addressReady({...p,city:' '}))
  const expected={street:'15990 NE 85th St',city:'Redmond',zip:'98052'}
  for(const tail of [' #31',' Suite 31',' Unit 31',' Apt. 3B',' Apt #3'])assert.deepEqual(lookupAddress({...p,street:expected.street+tail}),expected)
  let count=0
  const request=async (url,opts)=>{
    count++
    assert.equal(url,'/api/lookup')
    assert.deepEqual(JSON.parse(opts.body),expected)
    return lookupRequest(post(JSON.parse(opts.body)),stub,asOf)
  }
  const signal=new AbortController().signal
  assert.ok((await findOfficials({...p,street:' '},signal,request)).error)
  assert.equal(count,0)
  const m=await findOfficials(p,signal,request)
  assert.equal(count,1)
  assert.equal(m.ld,48)
  assert.equal(m.council,6)
  assert.equal(m.city,'Redmond')
  assert.deepEqual(contacts(2,m).map(r=>r.email).sort(),serving[48].map(r=>r.email).sort())
  assert.deepEqual(contacts(3,m).map(r=>r.email),[king.find(k=>k.district===6).email,'council@redmond.gov'])
  assert.deepEqual(contacts(0,m).map(r=>r.email),['Consumer@utc.wa.gov'])
  assert.deepEqual(contacts(1,m).map(r=>r.email),['Records@utc.wa.gov'])
  assert.deepEqual(contacts(4,m).map(r=>r.email),['Major.Projects@pse.com'])
  assert.equal(contacts(4,m)[0].url,urls.projects)
  const sender=senderForDrafts({...p,service:'electric'},true)
  assert.ok(draft(4,0,sender,m).includes(publicSources.report))
  assert.ok(draft(3,0,sender,m).includes(publicSources.report))
  assert.ok(!draft(3,0,sender,m).includes(publicSources.king))
  for(const topic of [2,3,4]){
    const body=draft(topic,0,sender,m)
    assert.ok(body.includes('Apt #3, Redmond, WA 98052-1234'))
    assert.ok(!draft(topic,0,senderForDrafts(p,false),m).includes('15990 NE'))
  }
  assert.ok(!draft(0,0,sender,m).includes('15990 NE'))
})

test('address suggestions use only a street prefix, keep distinct towns and ignore duplicates',async()=>{
  assert.equal(suggestStreet('15990 '),'')
  assert.equal(suggestStreet('15990 NE 85th St Apt 4'),'15990 NE 85th St')
  const street=suggestStreet('15990 NE 85')
  let sent=0
  const request=async (url,opts)=>{
    sent++
    assert.equal(new URL(url).hostname,'webgis.dor.wa.gov')
    assert.deepEqual(Object.fromEntries(opts.body),{text:street,maxSuggestions:'10',f:'json'})
    const suggestions=['15990 NE 85TH ST, REDMOND, WA, 98052','15990 NE 85th St, Redmond, WA, 98052','15990 NE 85TH ST, VANCOUVER, WA, 98682','15990 NE 85th ST, OTHER, OR, 97001','15991 NE 85th St, Redmond, WA, 98052','15990 NW 85th St, Redmond, WA, 98052','15990 West Rd, Redmond, WA, 98052'].map(text=>({text,isCollection:false}))
    return Response.json({suggestions})
  }
  const res=await suggestRequest(post({street,name:'Example',story:'Private'}),request)
  assert.equal(res.headers.get('cache-control'),'private, no-store')
  assert.deepEqual((await res.json()).suggestions.map(x=>x.city+' '+x.zip),['Redmond 98052','Vancouver 98682'])
  await suggestRequest(post({street:'15990'}),request)
  assert.equal(sent,1)
  assert.equal((await suggestRequest(post({street}),async()=>{throw Error()})).status,503)
})
