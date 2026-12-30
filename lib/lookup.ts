import incomingDirectory from '../data/districts.json' with {type:'json'}
import {dayInWA,urls} from './records.ts'

type Person = typeof incomingDirectory[1][0]
export type Match = {
  county:string, city:string, ld:number, council:number|null, point?:{lat:number,lng:number},
  legislators:Person[], roster:string, rosterStatus?:'current'|'verify', rosterNote?:string,
  incoming?:Person[], validUntil?:string, boundaryYear?:number
}
type Geo = Pick<Match,'county'|'city'|'ld'|'boundaryYear'> & {x:number,y:number}
type Seat = Pick<Person,'district'|'chamber'> & {id:string}
type Live = Omit<Person,'url'> & Seat
type Fetcher = typeof fetch
const districtList:Record<string,Person[]> = incomingDirectory
const text = (v:unknown) => typeof v==='string' ? v.trim() : ''
const valid = (n:number, max:number) => Number.isInteger(n) && n>0 && n<=max
const decode = (s:string) => s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&#(\d{1,6});/g,(_,n)=>String.fromCodePoint(Number(n)))
const normalizePhone = (s:string) => {
  const digits=s.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'')
  return digits.length===10?digits.replace(/(\d{3})(\d{3})(\d{4})/,'$1-$2-$3'):digits.length===7?'360-'+digits.slice(0,3)+'-'+digits.slice(3):''
}

// A biennium includes former sponsors. Never infer office, chamber or service from a phone number.
export function parseRoster(xml:string):Live[]{
  const members:Live[]=[]
  for(const record of xml.matchAll(/<(?:\w+:)?Member\b[^>]*>([\s\S]*?)<\/(?:\w+:)?Member>/gi)){
    const get=(tag:string) => decode(record[1].match(new RegExp('<(?:\\w+:)?'+tag+'\\b[^>]*>([^<]*)</(?:\\w+:)?'+tag+'>','i'))?.[1]?.trim()||'')
    const id=get('Id'),district=Number(get('District')),last=get('LastName'),name=get('Name')||[get('FirstName'),last].filter(Boolean).join(' ')
    const email=get('Email').toLowerCase()
    if(!/^\d+$/.test(id)||!valid(district,49)||!last||!name||!/^[-a-z0-9_.']+@leg\.wa\.gov$/i.test(email))continue
    const agency=get('Agency')||get('Chamber')||get('MemberType')
    const chamber=/^(S|Senate|Senator)$/i.test(agency)?'Senator':/^(H|House|Representative)$/i.test(agency)?'Representative':''
    if(chamber)members.push({id,district,name,last,chamber,email,party:get('Party')||'Unlisted',phone:normalizePhone(get('Phone')).replace(/^.*-0000$/,'')})
  }
  return members
}

function activeSeats(html:string):Seat[]{
  const seats:Seat[]=[]
  for(const [row] of html.matchAll(/<tr\b[^>]+>/gi)){
    const field=(attribute:string)=>row.match(new RegExp('\\s'+attribute+'="([^"]+)"','i'))?.[1]
    const id=field('data-id')?.match(/^member-(\d+)$/)?.[1]
    const district=Number(field('data-district')),agency=field('data-chamber')
    const chamber=agency==='Senate'?'Senator':agency==='House of Representatives'?'Representative':''
    if(id&&valid(district,49)&&chamber)seats.push({district,chamber,id})
  }
  return seats
}

async function request(url:string,fetcher:Fetcher,ms:number){
  const abort=new AbortController()
  const timeout=setTimeout(()=>abort.abort(),ms)
  try{
    const response=await fetcher(url,{signal:abort.signal,redirect:'follow',headers:{Accept:'application/json, text/xml, application/xml, text/html'}})
    if(!response.ok)throw new Error('Service error')
    return await response.text()
  }finally{clearTimeout(timeout)}
}

// RCW 44.04.021 sets regular terms at the second Monday in January in Washington.
// Review district vintages when updating this table. An unreviewed period
// never supplies recipients.
const terms=[
  {start:'2025-01-13',end:'2027-01-11',period:'2025-26',vintages:[2024,2025,2026]},
  {start:'2027-01-11',end:'2029-01-08',period:'2027-28',vintages:[2026,2027,2028]}
]
type Delegation = Pick<Match,'legislators'|'roster'|'rosterStatus'|'rosterNote'|'incoming'|'validUntil'>
type CachedRoster = {key:string,expires:number,people:Live[],seats:Seat[]}
// Cache the two public documents only, never an address or its lookup result.
const cache=new WeakMap<Fetcher,CachedRoster>()
async function roster(period:string,day:string,fetcher:Fetcher){
  const key=period+'-'+day
  const saved=cache.get(fetcher)
  if(saved&&saved.key===key&&saved.expires>Date.now())return saved
  const [xml,html]=await Promise.all([
    request('https://wslwebservices.leg.wa.gov/SponsorService.asmx/GetSponsors?biennium='+period,fetcher,4200),
    request(urls.directory,fetcher,4200)
  ])
  const result={key,expires:Date.now()+15*60*1000,people:parseRoster(xml),seats:activeSeats(html)}
  if(result.people.length&&result.seats.length)cache.set(fetcher,result)
  return result
}
async function getMembers({ld,boundaryYear}:Geo,fetcher:Fetcher,now:Date):Promise<Delegation>{
  const day=dayInWA(now)
  const term=terms.find(t=>t.start<=day&&day<t.end)
  const verify=(rosterNote:string):Delegation=>({legislators:[],rosterStatus:'verify',roster:term?.period||'unverified',rosterNote})
  if(!term||!boundaryYear||!term.vintages.includes(boundaryYear)||boundaryYear>Number(day.slice(0,4))){
    return verify('Please verify the current district boundaries and members with the Washington Legislature.')
  }
  try{
    const {people,seats}=await roster(term.period,day,fetcher)
    const current=seats.filter(s=>s.district===ld)
    const uncertain=verify('The active directory and term roster could not confirm all three seats. Check the official directory before contacting legislators.')
    if(current.length!==3||current.filter(s=>s.chamber==='Senator').length!==1)return uncertain
    const legislators:Person[]=[]
    for(const seat of current){
      const matches=people.filter(m=>m.id===seat.id&&m.chamber===seat.chamber&&m.district===ld)
      if(matches.length!==1||seats.filter(s=>s.id===seat.id).length!==1)return uncertain
      const {id,...member}=matches[0]
      legislators.push({...member,url:'https://leg.wa.gov/legislators/member/'+id})
    }
    if(new Set(legislators.map(p=>p.email)).size!==3)return uncertain
    legislators.sort((a,b)=>b.chamber.localeCompare(a.chamber))
    // The upcoming directory is informational only. Do not include any
    // incoming email addresses, phone numbers or preaddressed form links.
    const incoming=day>='2026-12-27'&&day<'2027-01-11'
      ? districtList[ld].filter(p=>!legislators.some(m=>m.chamber===p.chamber&&(m.name===p.name||m.email===p.email)))
        .map(p=>({...p,email:'',phone:'',url:urls.directory}))
      : []
    const validUntil=new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10)
    return {legislators,roster:term.period,rosterStatus:'current',validUntil,incoming,
      rosterNote:'Checked against the Legislature’s serving members and '+term.period+' roster on '+day+' (Pacific).'}
  }catch{
    return verify('The Legislature’s live directory could not be verified. Use the official lookup for current contacts.')
  }
}

function censusLocation(raw:string,expectedZip?:string){
  const matches=JSON.parse(raw)?.result?.addressMatches
  if(!Array.isArray(matches)||matches.length!==1)return null
  const hit=matches[0], data=hit.geographies
  if(expectedZip&&hit.addressComponents?.zip&&hit.addressComponents.zip!==expectedZip)return null
  const countyRow=data?.Counties?.[0]
  if(data?.Counties?.length!==1||!countyRow || (countyRow.STATE && String(countyRow.STATE)!=='53') || (hit.addressComponents?.state && hit.addressComponents.state!=='WA'))return null
  const {x,y}=hit.coordinates||{}
  if(!Number.isFinite(x)||!Number.isFinite(y)||x < -125||x > -116.8||y<45.5||y>49.1)return null
  const county=text(countyRow.NAME).replace(/ County$/i,'')
  return county?{county,x,y,data}:null
}

export function readCensus(raw:string,expectedZip?:string):Geo|null{
  const location=censusLocation(raw,expectedZip)
  if(!location)return null
  const {county,x,y,data}=location
  const districtLayer=(side:'Upper'|'Lower')=>{
    const pattern=new RegExp('^(\\d{4}) State Legislative Districts?\\s*[-(]\\s*'+side+'\\b','i')
    const layers=Object.keys(data).filter(k=>pattern.test(k))
    if(layers.length!==1||data[layers[0]]?.length!==1)return null
    const row=data[layers[0]][0],year=Number(layers[0].match(pattern)?.[1])
    const code=Number(row[side==='Upper'?'SLDU':'SLDL']??row.BASENAME)
    if(!valid(code,49)||(row.LSY&&Number(row.LSY)!==year)||(row.STATE&&String(row.STATE)!=='53'))return null
    return {year,code}
  }
  const upper=districtLayer('Upper'),lower=districtLayer('Lower')
  const ld=upper?.code??lower?.code
  if(!ld||((data['Incorporated Places']?.length??0)>1))return null
  const city=text(data['Incorporated Places']?.[0]?.NAME).replace(/ (city|town)$/i,'')
  const boundaryYear=upper&&lower&&upper.year===lower.year&&upper.code===lower.code?upper.year:undefined
  return {county,city,ld,x,y,boundaryYear}
}
async function kingDistrict(geo:Geo,fetcher:Fetcher){
  const q=new URLSearchParams({geometry:geo.x+','+geo.y,geometryType:'esriGeometryPoint',inSR:'4326',spatialRel:'esriSpatialRelIntersects',outFields:'kccdst',returnGeometry:'false',f:'json'})
  try{
    const rows=JSON.parse(await request('https://gismaps.kingcounty.gov/arcgis/rest/services/Districts/KingCo_Electoral_Districts/MapServer/1/query?'+q,fetcher,4800))?.features
    const attrs=rows?.[0]?.attributes, n=Number(attrs?.kccdst??attrs?.KCCDST)
    if(rows?.length===1&&valid(n,9))return n
  }catch{ /* Keep the verified state delegation even when county data is unavailable. */ }
  return null
}

const json=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
// Validate and geocode once. Map searches need no district or roster data.
async function geocode<T>(req:Request,fetcher:Fetcher,parse:(raw:string,zip:string)=>T|null,onSubmission?:()=>Promise<unknown>):Promise<Response|T>{
  if(!req.headers.get('content-type')?.includes('application/json'))return json({error:'Use a JSON request.'},415)
  if(Number(req.headers.get('content-length'))>4096)return json({error:'Please shorten your address.'},413)
  const raw=await req.text()
  if(raw.length>1000)return json({error:'Please shorten your address.'},413)
  let values
  try{values=JSON.parse(raw)}catch{return json({error:'Check the form and try again.'},400)}
  const street=text(values?.street),place=text(values?.city),zip=text(values?.zip)
  if(!street||street.length>125||!place||place.length>60||!/^98\d{3}$|^99[0-4]\d{2}$/.test(zip))return json({error:'Enter a street address, city and five-digit Washington ZIP code.'},400)
  // Count a validated submission even if the geocoder later finds no match.
  try{await onSubmission?.()}catch{/* A counter outage must never prevent lookup. */}
  let geo:T|null
  try{
    const url='https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?address='+encodeURIComponent(street+', '+place+', WA '+zip)+'&benchmark=Public_AR_Current&vintage=Current_Current&format=json'
    geo=parse(await request(url,fetcher,8500),zip)
  }catch{return json({error:'Address lookup requires an internet connection. Check your connection and try again.'},503)}
  if(!geo)return json({verifyDistrict:true,error:'We couldn’t match one Washington address. Check the street, city and ZIP code. Try the street address without an apartment or unit number.'},422)
  return geo
}

export async function mapLookupRequest(req:Request,fetcher:Fetcher=fetch,onSubmission?:()=>Promise<unknown>){
  const geo=await geocode(req,fetcher,censusLocation,onSubmission)
  if(geo instanceof Response)return geo
  return json({county:geo.county,point:{lat:geo.y,lng:geo.x}})
}

export async function lookupRequest(req:Request,fetcher:Fetcher=fetch,now:Date=new Date(),onSubmission?:()=>Promise<unknown>){
  const geo=await geocode(req,fetcher,readCensus,onSubmission)
  if(geo instanceof Response)return geo
  const {county,city,ld}=geo
  const [members,council]=await Promise.all([getMembers(geo,fetcher,now),county==='King'?kingDistrict(geo,fetcher):null])
  return json({county,city,ld,council,point:{lat:geo.y,lng:geo.x},boundaryYear:geo.boundaryYear,...members})
}
