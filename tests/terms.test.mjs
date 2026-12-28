import assert from 'node:assert/strict'
import {test} from 'node:test'
import {lookupRequest} from '../lib/lookup.ts'
import before from '../data/previous.json' with {type:'json'}
import after from '../data/districts.json' with {type:'json'}

const beforeMidnight='2027-01-11T07:59:59Z'
const afterMidnight='2027-01-11T08:00:00Z'
const agency=m=>m.chamber==='Senator'?'Senate':'House'
function services({members=before[48],sponsors=members,year=2026,lower=48,county='King'}={}){
  const calls=[]
  const id=m=>[...new Set([...members,...sponsors].map(p=>p.email))].indexOf(m.email)+1
  const xml=sponsors.map(m=>'<Member><Id>'+id(m)+'</Id><Name>'+m.name+'</Name><LastName>'+m.last+'</LastName><Agency>'+agency(m)+'</Agency><District>48</District><Email>'+m.email+'</Email></Member>').join('')
  const html=members.map(m=>'<tr data-chamber="'+(agency(m)==='Senate'?'Senate':'House of Representatives')+'" data-id="member-'+id(m)+'" data-district="48"></tr>').join('')
  const fetcher=async path=>{
    const url=new URL(path)
    if(url.hostname==='geocoding.geo.census.gov'){
      return Response.json({result:{addressMatches:[{coordinates:{x:-122.13,y:47.67},geographies:{
        Counties:[{NAME:county+' County',STATE:'53'}],
        [year+' State Legislative Districts - Upper']:[{LSY:year,SLDU:'048'}],
        [year+' State Legislative Districts - Lower']:[{LSY:year,SLDL:lower}]
      }}]}})
    }
    if(url.hostname==='gismaps.kingcounty.gov')return Response.json({features:[{attributes:{kccdst:6}}]})
    if(url.hostname==='leg.wa.gov')return new Response(html)
    if(url.hostname==='wslwebservices.leg.wa.gov'){
      calls.push(url.searchParams.get('biennium'))
      return new Response(xml)
    }
    throw Error('Unexpected host')
  }
  return {fetcher,calls}
}
async function match(service,instant=beforeMidnight){
  const req=new Request('https://example.org/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({street:'15670 NE 85th St',city:'Redmond',zip:'98052'})})
  return (await lookupRequest(req,service.fetcher,new Date(instant))).json()
}

test('January term starts at Washington midnight, not UTC midnight or January 1',async()=>{
  const old=services()
  const result=await match(old)
  assert.deepEqual(old.calls,['2025-26'])
  assert.equal(result.validUntil,'2027-01-11')
  assert.equal(result.rosterStatus,'current')
  assert.ok(result.legislators.some(m=>m.last==='Walen'))
  assert.deepEqual(result.incoming.map(p=>p.last),['Forsythe'])
  assert.ok(result.incoming.every(m=>!m.email&&!m.phone))
  const upcoming=services({members:after[48]})
  const next=await match(upcoming,afterMidnight)
  assert.deepEqual(upcoming.calls,['2027-28'])
  assert.equal(next.legislators[2].last,'Forsythe')
  assert.equal(next.incoming.length,0)
  assert.equal(next.validUntil,'2027-01-12')
})
test('former sponsors are excluded and unresolved appointments do not receive drafts',async()=>{
  const extra=[...before[48],after[48][2]]
  const result=await match(services({sponsors:extra}))
  assert.ok(result.legislators.every(m=>m.last!=='Forsythe'))
  const changed=await match(services({members:after[48],sponsors:before[48]}))
  assert.equal(changed.rosterStatus,'verify')
  assert.deepEqual(changed.legislators,[])
  const vacancy=await match(services({members:before[48].slice(0,2)}))
  assert.equal(vacancy.rosterStatus,'verify')
  assert.deepEqual(vacancy.legislators,[])
})
test('inconsistent or stale state districts and unreviewed terms preserve only local contacts',async()=>{
  for(const [service,date] of [[services({lower:45}),beforeMidnight],[services({year:2022}),beforeMidnight],[services(),'2029-01-08T08:00:00Z']]){
    const result=await match(service,date)
    assert.equal(result.rosterStatus,'verify')
    assert.deepEqual(result.legislators,[])
    assert.equal(result.council,6)
    assert.deepEqual(service.calls,[])
  }
})
