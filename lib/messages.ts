import {dayInWA,docketState,dockets,reviewDates,urls} from './records.ts'
import type {Match} from './lookup'
import king from '../data/king.json' with {type:'json'}
import counties from '../data/counties.json' with {type:'json'}
import cities from '../data/cities.json' with {type:'json'}
import territory from '../data/territory.json' with {type:'json'}

// PSE's map describes utility service by county. Municipal boundaries identify
// public officials, not which utility supplies any particular address.
export const serviceMap='https://www.pse.com/-/media/PDFs/1213_ServiceAreaMap.pdf'
export const serviceCounties=Object.keys(territory.counties)
export function region(county:string){
  return Object.hasOwn(territory.counties,county)?territory.counties[county as keyof typeof territory.counties]:undefined
}
export function municipalities(county:string){
  return Object.keys(region(county)?.places??{}).sort((a,b)=>a.localeCompare(b,'en'))
}
export const serviceOptions = {
  unknown:'I’m unsure',electric:'Electricity',gas:'Natural gas',both:'Both',neither:'Neither'
}
export type Service=keyof typeof serviceOptions
export function serviceNote(county:string){
  const service=region(county)?.service
  if(!service)return county+' County is outside PSE’s mapped area. You can still ask for local improvements and statewide protections.'
  const available=service==='both'?'electricity and natural gas':service==='gas'?'natural gas only':'electricity only'
  return 'PSE’s map shows '+available+' in parts of '+county+' County. Check your bill for the provider at your address.'
}
export const electricService=(service:Service='unknown')=>service==='electric'||service==='both'
export function matchesServiceMap(county:string,service:Service){
  const area=region(county)?.service
  return service==='unknown'||service==='neither'||area==='both'||(area===service&&service!=='both')
}
export const districtsURL=urls.districts
export const councilURL="https://kingcounty.gov/en/dept/council/governance-leadership/county-council/councilmembers-districts"
export const utcURL=urls.rates
export const pbrURL=urls.pbr
export const topics = [
  {title:'PSE rates and grid investment', step:'Rates', prefix:'PSE rate case '+dockets[0].id},
  {title:'UTC reliability standards', step:'Standards', prefix:'U-210590'},
  {title:'Your state legislators', step:'State', prefix:''},
  {title:'Your local government', step:'Local', prefix:''},
  {title:'Contact PSE directly', step:'PSE', prefix:'PSE infrastructure'}
]
// Keep each choice specific enough to write in the sender's own voice.
export const impactLabels=['Spoiled food','Work disruption','Generator costs','Hotel costs','Medical concern','Heating concern']
const impactPhrases=['some of my food spoiled','I had trouble getting my work done','I had extra costs for a generator','I paid for a hotel','I was worried about a medical need','I was concerned about keeping my home warm']
export const tones=['Concise','Detailed','Personal impact']
export const personalTone=2
export type OutageDetails={
  hours:string,unit:string,impacts:number[],story:string
  // Keep track of which suggestions the sender has rewritten in their own words.
  reworded?:{duration:boolean,impacts:number[]}
}
export type Profile=OutageDetails&{service?:Service,name:string,mailing?:string,phone?:string,replyEmail?:string,street:string,city:string,zip:string}
export function outageDetails({hours,unit,impacts,story,reworded}:Profile):OutageDetails{
  return {hours,unit,impacts,story,...(reworded&&{reworded})}
}
export const emptyProfile:Profile={name:'',street:'',city:'',zip:'',hours:'',unit:'hours',impacts:[],story:''}
export type Contact={name:string,email:string,url:string,phone?:string,note?:string,role?:string,link?:string}
const extraCounties:Record<string,Contact>={
  Spokane:{name:'Spokane County Commissioners',email:'',phone:'509-477-2694',url:'https://www.spokanecounty.gov/formcenter/allcategories-0/66',link:'Write to the commissioners'},
  Clark:{name:'Clark County Council',email:'',url:'https://clark.wa.gov/councilors/write-councilor',link:'Write to a councilor'}
}
const extraCities:Record<string,Contact>={
  'Spokane/Spokane':{name:'Spokane City Council',email:'citycouncil2@spokanecity.org',url:'https://my.spokanecity.org/directory/officials/',link:'Council directory'},
  'Clark/Vancouver':{name:'Vancouver City Council',email:'council@cityofvancouver.us',phone:'360-487-8629',url:'https://www.cityofvancouver.us/departments/mayor-city-council/',link:'Mayor and council'}
}
export function contacts(i:number,match:Match|null,now=new Date()):Contact[]{
  const day=dayInWA(now)
  const current=day>=reviewDates.contacts.checked&&day<reviewDates.contacts.review
  if(i===4)return [{name:'Puget Sound Energy',role:'Major Projects team',email:current?'Major.Projects@pse.com':'',
    phone:current?'1-888-404-8773':'',url:urls.projects,link:'Projects and contact details',
    note:current?'For infrastructure questions only. Use PSE’s outage service to report a current outage.':'Check the team’s current contact information on PSE’s projects page.'}]
  if(i<2){
    const filing=docketState(dockets[i],now).kind==='open'
    const role=i===0?(filing?'Public comments':'Consumer Protection · Rate inquiry'):(filing?'Records Center · Filing assistance':'Records Center · Participation inquiry')
    const email=i===0?(filing?'comments@utc.wa.gov':'Consumer@utc.wa.gov'):'Records@utc.wa.gov'
    return [{name:'Washington Utilities and Transportation Commission',role,email:current?email:'',
      url:current?dockets[i].source:urls.divisions,link:current?(i?'Participation guide':'Public comment guide'):'Verify the UTC contact'}]
  }
  if(!match)return []
  if(i===2){
    if(match.rosterStatus!=='current'||!match.validUntil||day>=match.validUntil||!match.legislators.length){
      return [{name:'Washington State Legislature',email:'',url:districtsURL,link:'Verify serving legislators',note:'Use the official District Finder to confirm recipients before sharing your draft.'}]
    }
    return match.legislators.map(l=>({...l,note:l.phone?'':'Direct line unavailable. Use the legislative directory.',role:l.chamber+' · District '+match.ld+' · '+({D:'Democrat',R:'Republican'}[l.party]||l.party),link:'Legislative contact'}))
  }
  const {city,county,council}=match
  const people:Contact[]=[]
  const fresh=day>=reviewDates.local.checked&&day<reviewDates.local.review
  if(county==='King'){
    const rep=king.find(m=>m.district===council)
    if(rep&&fresh)people.push({...rep,role:'King County Council · District '+council,link:'Councilmember page'})
    else people.push({name:'King County Council',email:'',url:councilURL,link:'Find your council district',note:'Check the county website to contact your councilmember separately.'})
  }else{
    const rep=Object.hasOwn(counties,county)?counties[county as keyof typeof counties]:extraCounties[county]
    people.push(rep||{name:county+' County',email:'',url:urls.counties,link:'Find the county website'})
  }
  if(city){
    const places:Record<string,string>=region(county)?.places??{}
    const local=municipalities(county).find(k=>k.toLowerCase()===city.toLowerCase())
    const name=local||city
    const councilName=name+(territory.towns.includes(name)?' Town Council':' City Council')
    const contact=local&&Object.hasOwn(cities,local)?cities[local as keyof typeof cities]:null
    if(contact)people.push({name:councilName,...contact,link:'Council & public comment'})
    else people.push(extraCities[county+'/'+city]||{
      name:councilName,email:'',url:local?places[local]:urls.cities,
      link:local?'Visit '+name+' website':'Find the municipal website'
    })
  }
  return people.map(c=>fresh||!c.email?c:{...c,email:'',phone:'',note:'Check the current contact on the official website before sending.'})
}

export function locationLine(match:Match){
  return match.city?match.city+', '+match.county+' County':'Unincorporated '+match.county+' County'
}

// PDF page numbers include cover sheets. Labels refer to the printed exhibit pages.
export const energySources={
  refund:'https://apiproxy.utc.wa.gov/cases/GetDocument?docID=240&year=2026&docketNumber=260005#page=72',
  spending:'https://apiproxy.utc.wa.gov/cases/GetDocument?docID=260&year=2026&docketNumber=260005#page=2',
  billShare:'https://www.pse.com/press-release/details/PSE-statement-on-Attorney-General-legislation',
  quarterly:'https://www.sec.gov/Archives/edgar/data/1085392/000108539226000020/psd-20260930.htm',
  adjustment:'https://apiproxy.utc.wa.gov/cases/GetDocument?docID=3&year=2026&docketNumber=260896#page=2'
}

export const publicSources={
  results:'https://www.pse.com/en/pages/customer-service-guarantees',
  report:'https://www.pse.com/-/media/PDFs/2774_SQI_Report_Card_2025.pdf',
  tariff:'https://www.pse.com/-/media/PDFs/elec_sch_131.pdf',
  ofgem:'https://www.ofgem.gov.uk/your-energy-supply/problems-your-energy-supply/check-if-you-can-get-payment-power-cut',
  funding:'https://www.ofgem.gov.uk/sites/default/files/2026-06/ED2-Price-Control-Financial-Handbook-v4.0.pdf#page=15',
  shareholders:'https://www.ofgem.gov.uk/sites/default/files/docs/2020/07/ed2_ssmc_annex_1_delivering_value_for_money_services_for_customers.pdf#page=53',
  incentives:'https://www.ofgem.gov.uk/sites/default/files/2026-01/ED-annual-report-2024-2025.pdf#page=14',
  proposal:'https://pugetenergy.com/document/2026_EEI_Financial_Conference_Puget_Energy_FINAL.pdf#page=8',
  ag:'https://www.atg.wa.gov/news/news-releases/ag-brown-continues-fight-against-excessive-energy-rate-increases-challenge-pse',
  king:'https://kingcounty.legistar.com/LegislationDetail.aspx?GUID=6C08CF43-EB28-48BF-BC6F-7476EB75A359&ID=4126074',
  utcRule:'https://app.leg.wa.gov/WAC/default.aspx?cite=480-07-140'
}

export function hasName(name:string){
  return /\p{L}/u.test(name.trim())
}

function references(i:number,detailed:boolean,includeCredits:boolean,showRates:boolean,hasPerformanceClaim:boolean,king:boolean,includeMetrics:boolean){
  const r=publicSources
  const refs:string[]=[]
  if(i<2)refs.push('UTC guidance\n'+dockets[i].source)
  refs.push('UTC staff reply, Dec 28, 2026 (WAPower summary)\n'+urls.staffSummary)
  if(includeMetrics){
    refs.push('UTC reporting notice, Dec 29, 2026 (U-210590, pp. 1–2)\n'+urls.metrics)
    if(i<3)refs.push('Annual reliability rule (WAC 480-100-398)\n'+urls.law)
  }
  if(i===0&&showRates){
    refs.push('PSE revised rate proposal, p. 8\n'+r.proposal)
    if(detailed)refs.push('WA Attorney General\n'+r.ag)
  }
  if(hasPerformanceClaim){
    refs.push('PSE system performance, 2025\n'+r.report)
    if(i===0)refs.push('PSE annual results\n'+r.results)
  }
  if(i===3&&king)refs.push('King County Ordinance 19004\n'+r.king)
  if(i===4)refs.push('PSE system projects\n'+urls.projects)
  if(includeCredits&&(i===1||i===2)){
    refs.push('PSE 120-hour guarantee, Schedule 131\n'+r.tariff+'#page=1','British storm payments\n'+r.ofgem,
      'Shareholder funding, Ofgem §5.64\n'+r.shareholders,'Price controls, §3.7(h–i)\n'+r.funding,
      'Ofgem reliability incentives, table 6\n'+r.incentives)
  }
  return refs.length?['Sources',...refs].join('\n\n'):''
}

function energyReferences(i:number,detailed:boolean,gasArea:boolean){
  const refs=['Tracker refund (SEF-1T, p. 69)\n'+energySources.refund]
  if(i===0||i===2||((i===1||i===4)&&detailed))refs.push('Tracker spending (SEF-14, p. 1)\n'+energySources.spending)
  if(detailed&&i===0&&!gasArea)refs.push('PSE statement on the 30% estimate\n'+energySources.billShare)
  if(detailed&&(i===0||i===2))refs.push('Allowance balances (Q3 2026 Form 10-Q, p. 30)\n'+energySources.quarterly)
  if(detailed&&((i===0&&!gasArea)||i===3))refs.push('Electric bill adjustment (UE-260896, p. 2)\n'+energySources.adjustment)
  return ['PSE sources',...refs].join('\n\n')
}

function durationOf(p:OutageDetails){
  const n=Number(p.hours)
  return n>0&&n<=100000?p.hours.trim()+' '+(n===1?p.unit.slice(0,-1):p.unit):''
}

function suggestedOutageText(p:OutageDetails){
  const duration=p.reworded?.duration?'':durationOf(p)
  const note=p.story.trim()
  // The free text is the sender's. Never rewrite it or infer who caused the outage.
  const details:string[]=[]
  const mentionsDuration=duration&&note.toLowerCase().split(/[!?\n]|\.\s/).some(line=>
    (' '+line).includes(' '+duration)&&/\b(?:power|outage|blackout|electricity|lights|out)\b/.test(line))
  const selected=impactPhrases.filter((phrase,index)=>p.impacts.includes(index)&&!p.reworded?.impacts.includes(index)&&!note.toLowerCase().includes(phrase.toLowerCase()))
  if(duration&&!mentionsDuration){
    const impact=selected.length%2===1?selected.shift():''
    const consequence=impact?.startsWith('I ')?' and '+impact.slice(2):impact?', and '+impact:''
    details.push('I went '+duration+' without power'+consequence+'.')
  }
  for(let n=0;n<selected.length;n+=2){
    const first=selected[n]
    details.push(first[0].toUpperCase()+first.slice(1)+(selected[n+1]?', and '+selected[n+1]:'')+'.')
  }
  return details.join(' ')
}

// Show the same paragraph in the editable field and in each generated email.
// Keep whitespace while typing so the cursor can move past a sentence.
export function outageText(p:OutageDetails){
  const suggested=suggestedOutageText(p)
  return suggested+(suggested&&p.story&&!/^\s/.test(p.story)?' ':'')+p.story
}

export function outageNote(p:OutageDetails){
  return outageText(p).trim()
}

export function editOutageText(p:OutageDetails,value:string):OutageDetails{
  const suggested=suggestedOutageText(p)
  if(!suggested)return {...p,story:value}
  const rest=value.slice(suggested.length)
  if(value.startsWith(suggested)&&(!rest||/^\s/.test(rest)))return {...p,story:rest}
  // An edit inside the suggestion takes precedence. New impact choices can still add text.
  return {...p,story:value,reworded:{duration:!!durationOf(p),impacts:p.impacts}}
}

export function updateOutageChoices(p:OutageDetails,change:Partial<Pick<OutageDetails,'hours'|'unit'|'impacts'>>):OutageDetails{
  const next={...p,...change}
  if(p.reworded){
    const impacts=p.reworded.impacts.filter(i=>next.impacts.includes(i))
    const duration=p.reworded.duration&&!!durationOf(next)
    next.reworded=duration||impacts.length?{duration,impacts}:undefined
  }
  if(suggestedOutageText(p)&&!suggestedOutageText(next))next.story=next.story.trimStart()
  return next
}

// The disclosure tracks the visible wording, including a duration in the subject.
export function includesOutageDetails(p:Profile,body:string,subject:string){
  const text=(body+'\n'+subject).toLowerCase()
  return [p.story.trim(),durationOf(p),...impactPhrases.filter((_,index)=>p.impacts.includes(index)).map(phrase=>phrase.replace(/^I /,''))]
    .some(part=>part&&text.includes(part.toLowerCase()))
}

function localGreeting(m:Match|null,now:Date){
  if(!m)return 'Dear local officials,'
  const [county,city]=contacts(3,m,now)
  const countyName=county.role?.startsWith('King County Council')?'Councilmember '+county.name:
    county.name===m.county+' County'?county.name+' officials':county.name
  return 'Dear '+[city?.name,countyName].filter(Boolean).join(' and ')+','
}

function energyNote(i:number,detailed:boolean,gas:boolean,current:boolean){
  if(!current)return 'Could you point me to the outcome of PSE’s proposed clean energy refund in UE-260005? I’d like to compare what customers paid with what PSE spent.'
  const question=[
    (gas?'I have a separate question about electric bills. ':'')+'PSE included $26.21 million in rates for operations and maintenance under its clean energy tracker and spent $20.04 million. PSE also collected $2.8 million above its overall revenue target. Can you tell me where things stand on the proposed $9 million refund?',
    'PSE proposed a $9 million clean energy tracker refund after it collected more and spent less than it expected. I’d like the commission to require the same comparison for grid work and have utilities return any excess to customers.',
    'PSE budgeted $26.21 million for operations and maintenance under its clean energy tracker and spent $20.04 million. PSE proposed a $9 million refund that includes excess collections. Would you require an independent audit and a deadline for paying customers back?',
    'PSE proposed a $9 million clean energy tracker refund for electric customers. Could you ask our local utility how it checks for excess charges and pays customers back?',
    'I also have a question about PSE’s proposed $9 million clean energy tracker refund. Will customers get that money, and where should they look for it on their bills?'
  ][i]
  if(!detailed)return question
  const details=[
    gas?'PSE reported collecting $11.8 million more than it spent on gas carbon allowances for 2023–25. Can you tell me how PSE plans to return that money to gas customers?':
      'I’d also like the UTC to check PSE’s 30% bill estimate for the Clean Energy Transformation Act. On carbon allowances, can you walk me through the difference between the $9.5 million electric balance PSE reported on September 30, 2026 and the $36.8 million refund in UE-260896?',
    'For operations and maintenance alone, PSE included $26.21 million in rates and spent $20.04 million. I’d like to see both numbers for each proposed project.',
    'For 2023–25 carbon allowances, PSE reported excess collections of $9.5 million for electricity and $11.8 million for gas. I’d like each utility to show customers what it returned for each service.',
    'PSE estimated a $3.82 monthly saving at 800 kWh under the 2027 carbon adjustment. Could you ask how much comes from ending the surcharge and how much customers get as a new credit?',
    'For operations and maintenance, you included $26.21 million in rates and spent $20.04 million. Could the team explain how that difference factors into the refund?'
  ][i]
  return question+'\n\n'+details
}

export function draft(i:number,tone:number,p:Profile,m:Match|null,includeCleanEnergy=false,credits=true,now=new Date()) {
  if(!hasName(p.name))return ''
  const day=dayInWA(now)
  const {street,city,zip,service='unknown'}=p
  const personal=tone===personalTone, detailed=tone===1
  const area=m?(m.city||'unincorporated '+m.county+' County'):'Washington'
  const place=street&&i>=2?[street,city,'WA '+zip].join(', '):m?(m.city||'Unincorporated '+m.county+' County')+', WA':'Washington'
  const gas=service==='gas'
  const consistent=!!m&&matchesServiceMap(m.county,service)&&day<reviewDates.coverage.review
  const localElectric=electricService(service)&&consistent
  const localGas=gas&&consistent
  const regional=!m||service==='neither'||!consistent||!region(m.county)
  const people=m?.rosterStatus==='current'&&m.validUntil&&day<m.validUntil?m.legislators.map(a=>a.chamber+' '+a.last):[]
  const route=i<2?docketState(dockets[i],now):null
  const showRates=day<reviewDates.rates.review&&route?.kind!=='final'&&route?.kind!=='check'
  const report=day<reviewDates.performance.review&&(i<3||localElectric)&&!(gas&&i===0)
  // Gas-only rate and project requests concern gas service. The other
  // actions address electric reliability regardless of the sender’s provider.
  const includeMetrics=!(gas&&(i===0||i===4))
  const compare=credits&&day<reviewDates.credits.review&&(i===1||i===2)
  const note=outageNote(p)
  const greeting=[
    route?.kind==='open'?'Dear Commission Secretary,':'Hello UTC Consumer Protection team,',
    'Hello UTC Records Center team,',
    people.length===3?'Dear '+people[0]+', '+people[1]+', and '+people[2]+',':'Dear Washington legislators,',
    i===3?localGreeting(m,now):'',
    'Hello PSE Major Projects team,'
  ][i]

  const procedure=route?.kind==='open'?'Please include my comments in '+dockets[i].id+'.':
    route?.kind==='final'?'Could you show me how the commission will follow up on its order in '+dockets[i].id+'?':
    i===0?'Could you tell me where PSE’s rate case stands (UE-260005 / UG-260006) and who can hear my concerns?':
    i===1?'Could you send me the next deadline and instructions for commenting on U-210590?':''
  const intro=[
    procedure,
    procedure,
    'Would you sponsor a bill that ties utility profits to targets for fewer and shorter outages?'+
      (personal?' I’d like to look up a street in '+area+' and see when a crew expects to get there.':''),
    'Could you ask the electric utility serving '+area+' for a repair schedule we can check by neighborhood?',
    !m?'Could you send me PSE’s statewide infrastructure plan? I’m interested in which lines your crews will work on first and when they’ll finish.':
      localElectric?'Could you send me the repair schedule for the lines that serve '+(street?'my address in ':'my part of ')+area+'?'+
        (personal?' Even a rough start date would help.':''):
      localGas?'Could you send me the schedule for gas infrastructure work in '+area+'? I’m interested in how your crews coordinate with the local electric utility.':
      regional?'Could you share PSE’s public infrastructure plan for preventing outages? I’m interested in how you decide which lines to fix first and when you expect to finish.':
      'Can you confirm whether PSE supplies electricity '+(street?'at the address below':'in my part of '+area)+'? If so, could you share your repair schedule? If another utility serves this area, I’d appreciate its contact details.'
  ][i]

  const rates=gas?'natural gas rate increases of 13.9% in 2027, 2.7% in 2028 and 2.8% in 2029':
    'electric rate increases of 13.5% in 2027, 3.9% in 2028 and 7.0% in 2029'+(service==='both'?'. For gas, PSE proposed 13.9%, 2.7% and 2.8% for those years':'')
  const result=report?[
    'In 2025, PSE’s electric customers averaged 178 minutes without power, excluding major event days. PSE missed its goal of under 155 and paid no penalty for it.',
    'PSE paid no penalty for missing its 2025 target of under 155 minutes without power per electric customer. Its systemwide average was 178 minutes, excluding major event days.',
    'In 2025, PSE’s electric customers averaged 178 minutes without power, excluding major event days. PSE’s goal was under 155.',
    'In 2025, PSE’s electric customers averaged 178 minutes without power, excluding major event days. Can we see the figures for '+area+' alongside that systemwide average?',
    'Your 2025 report puts the average across your system at 178 minutes without power per electric customer, excluding major event days.'
  ][i]:''
  const rateQuestion=(showRates?'PSE proposed overall '+rates+'. ':'')+
    (gas?'Before customers pay for gas infrastructure, I want the commission to check for cheaper options and keep electric work off gas bills.':
      'Before we pay for new infrastructure, can PSE show how much outage time we’d save and whether a cheaper option would work?')
  // These are proposals. Keep the return on equity separate from project costs,
  // regulatory fines and optional outage credits, including outside a comment window.
  const accountability=[
    (gas?'I’d support a higher return for PSE’s shareholders on gas service only after the commission verifies that PSE met its safety targets and reduced service interruptions.':
      'I’d support a higher return for PSE’s shareholders only after the commission verifies that PSE met targets for fewer and shorter outages.')+
      ' If PSE falls short, I want the commission to lower that return and set a deadline for PSE to make repairs.',
    'I’d like the UTC to set annual targets for fewer and shorter outages and publish the results for each circuit. A utility should earn a higher return for shareholders only if the UTC confirms it met both targets. If it misses either one, the utility should earn less and publish a repair schedule.',
    'Under that bill, the UTC could allow a higher return for shareholders only after it verifies that a regulated utility met both targets. If the utility falls short, I’d like the UTC to lower its return and require a public repair schedule for the lines with the most outages.',
    'I’d like you to urge the UTC to allow a higher return for shareholders only when the utilities it regulates meet targets for fewer and shorter outages. If a utility misses a target, please push for a lower return and ask its managers to explain their repair plan at a public meeting.',
    (localGas?'I think PSE should earn a higher return for shareholders only after the UTC verifies that PSE has met its gas safety targets and reduced service interruptions.':
      'I think PSE should earn a higher return for shareholders only after the UTC verifies that you’ve met targets for fewer and shorter outages.')+
      ' Would your rates team agree to a lower return if PSE misses a target? Please tell me who would be responsible for the repairs and when they’d be due.'
  ][i]
  // The filing instructions are historical. Avoid assuming a filing is complete
  // or that the local provider is regulated by the Commission.
  const followUp=[
    'Which of those lines would PSE fix first?',
    'Where can I find those lists? I’d like PSE to publish dates for maintenance and infrastructure upgrades on lines that keep appearing.',
    'At the hearing, could you ask which lines keep appearing and why?',
    'Could you ask our provider to share comparable local figures at that meeting?',
    'Could you match each recurring problem to a repair and a completion date?'
  ][i]
  const reporting=includeMetrics?
    'For April 2027, the UTC asked each electric utility it regulates to list the ten circuits with the most outages and the ten with the longest outages, both with and without major event days. '+followUp:''
  const metricDetails=includeMetrics&&detailed?
    'The notice calls for average minutes without power (SAIDI) and interruptions (SAIFI) per customer on each listed circuit, plus the number of years it appeared in the past five. It also asks for average and median outage lengths with and without planned outages, and separate minutes for public safety power shutoffs.':''
  const localWork='I’d like to compare the number and length of outages before and after each repair. If crews need to dig, coordinating permits with road repairs could save them from opening the same street twice.'
  const projectQuestion=localGas?'I’d like to know what gas customers will pay and how the work will help. Could you put me in touch with the person handling questions about electric outages?':
    localElectric?'I’d like to know how our area compares and what the repairs would cost customers.':
      'For each project, could you show what customers pay and how often and how long they lose power before and after the work?'

  // Each office can answer a different question. Keep the short version focused on that answer.
  const main=[
    [result,rateQuestion],
    [result],
    [[result,'Please hold a hearing when a utility misses a target so we can see what it spent and which repairs helped.'].filter(Boolean).join(' ')],
    [result,localWork],
    [[result,projectQuestion].filter(Boolean).join(' ')]
  ][i]

  const costComparison='Could the utility prevent as many outages by trimming trees or using covered wire as it could by burying short stretches of line? I’d also like to see what it would cost to install switches that isolate a damaged line.'
  const detail=[
    [(showRates?'PSE asked for a 10.8% return on equity. The Attorney General recommended 8.17%. ':'')+'Could you walk me through how the commission decides what shareholders should earn and how that affects a typical monthly bill?',
      gas?'For one gas project, I’d like to compare the original estimate with what PSE spent and what the commission allowed it to charge customers.':
        (report?'PSE missed its outage duration target each year from 2020 through 2025. ':'')+costComparison],
    ['How will the UTC use those filings alongside the annual reliability reports under WAC 480-100-398? Could you send me the workshop schedule for setting targets?',
      'Before approving more expensive work, the commission should compare options such as tree trimming and covered wire. Shareholders should cover avoidable overruns.'],
    ['At the hearing, I’d ask how many outage hours the utility expected to prevent and how many it saved. That would give people'+(m?' in District '+m.ld:'')+' a way to judge the cost on their bills.',costComparison],
    ['Could you tell me which agreement covers utility work on local roads? I’d appreciate a contact name and the date of the next meeting where residents can ask questions.',costComparison],
    [!localGas&&costComparison,'A link to the project updates and a contact for schedule changes would help me follow the work.']
  ][i]
  const personalReply=[
    gas?'A breakdown of a typical gas bill would help me make sense of the request.':'Can you give me an example of a project'+(m?' near '+area:'')+' and what it would cost a household each month?',
    'I’d appreciate a link to the next public meeting so I can follow the discussion.',
    '',
    'Is there a meeting I can attend to ask about our local lines?',
    localGas?'A link to the project updates would help.':'I’d appreciate the name of someone I can follow up with.'
  ][i]

  const penalty='UTC staff confirmed that utilities cannot pass Commission penalties on to customers through rates. '+[
    'Where can I see how the UTC checks that PSE’s shareholders absorb those costs?',
    'When a utility misses a target, could the UTC show whether it imposed a penalty and what the penalty cost shareholders?',
    'Could you ask the UTC to report the cost to shareholders and flag repeat violations?',
    'When a regulated utility pays a penalty, please ask what it cost shareholders and what the utility did to prevent a repeat.',
    'Could your rates team show how PSE records those costs so shareholders bear them?'
  ][i]
  const creditRequest=[
    'I’d also support automatic outage credits at shareholders’ expense, with larger credits for longer outages.',
    'I’d like shareholders to fund automatic outage credits that increase with the length of the outage.',
    'Would you also require shareholders to fund automatic outage credits? The longer someone goes without power, the more they should get back.',
    'I’d welcome your support for automatic outage credits at shareholders’ expense, with larger credits for longer outages.',
    'I’d like shareholders to fund automatic outage credits, with larger credits for longer outages.'
  ][i]
  const comparison=compare?(i===1?'In Great Britain, Ofgem ties network earnings to reliability targets. Network shareholders fund larger storm payments for each six hours past the qualifying deadline. PSE offers eligible customers $50 under its 120-hour guarantee.':
    'PSE offers eligible customers $50 under its 120-hour guarantee. In Great Britain, network shareholders fund storm payments that rise every six hours past the qualifying deadline. Ofgem also ties network earnings to reliability targets.')+
    (detailed?' For 2024–25, Ofgem reported a £9 million penalty for Northern Powergrid and a £2.1 million reward for SP Energy Networks (2020–21 prices, subject to final storm adjustments).':''):''
  const kingExample=i===3&&m?.county==='King'&&localElectric&&!m.city?'Does King County Ordinance 19004 affect the work crews can do on our roads?':''
  const signature=[p.name.trim(),...(i<2?[p.mailing?.trim()||place,p.phone?.trim(),p.replyEmail?.trim()]:[place])].filter(Boolean).join('\n')
  const freshEnergy=day<reviewDates.energy.review&&route?.kind!=='final'
  return [
    greeting,personal&&note,intro,accountability,!personal&&note,...main,
    reporting,metricDetails,...(detailed?detail:[]),kingExample,
    penalty,credits&&creditRequest,comparison,
    includeCleanEnergy&&energyNote(i,detailed,gas,freshEnergy),
    personal&&personalReply,'Thank you,\n'+signature,
    references(i,detailed,compare,showRates,report,!!kingExample,includeMetrics),
    includeCleanEnergy&&energyReferences(i,detailed&&freshEnergy,gas)
  ].filter(Boolean).join('\n\n')
}

// The routing label stays fixed. Keep personal stories, contact details and impact selections out of the subject.
export function subjectLine(i:number,tone:number,p:Profile,m:Match|null,energy=false,custom='',choice:number|string=0,credits=true,now=new Date()){
  const prefix=i===2&&m?'District '+m.ld:i===3&&m?locationLine(m):topics[i]?.prefix||''
  const gas=p.service==='gas'
  const confirmed=!!m&&matchesServiceMap(m.county,p.service??'unknown')&&dayInWA(now)<reviewDates.coverage.review
  const local=confirmed&&electricService(p.service)
  const status=i<2?docketState(dockets[i],now).kind:''
  const request=status==='final'?'Can I follow up on the commission’s order?':status==='check'?'Can you point me to the latest update?':''
  const standard=[
    request||(gas?'A question about gas infrastructure and rates':'Can you explain what PSE plans to fix?'),
    request||'My suggestion for fewer and shorter outages',
    'Could you help us get a repair schedule from our utility?',
    'Could you share the local plan to prevent outages?',
    local?'Could I see the repair schedule for my neighborhood?':gas&&confirmed?'Gas work in my area':m&&confirmed&&p.service!=='neither'?'Do you serve my area?':'Can I see your plans to prevent outages?'
  ]
  const detailed=[
    request||(gas?'A closer look at gas costs and PSE’s proposed return':'PSE’s proposed return and its outage record'),
    request||'Can we see reliability targets for each circuit?',
    'Could you hold a hearing on utility repairs and costs?',
    'Tree trimming or underground lines in our area?',
    gas&&confirmed?'Costs and timing for local gas work':'Can I follow the work on individual power lines?'
  ]
  const costs=[
    'Did PSE consider less expensive options?',
    'Could utility earnings depend on fewer outages?',
    'Can we see what the repairs cost and whether they helped?',
    'Could the utility coordinate repairs with roadwork?',
    'Can you explain the cost to customers?'
  ]
  const oversight=[
    gas?'Keeping electric grid costs off gas bills':'Which outage-prone circuits would PSE fix first?',
    'Where can I find the worst-performing circuit lists?',
    'Public reporting on utility penalties and repeat violations',
    'A question about utility work on local roads',
    'Could you put me in touch with the project lead?'
  ]
  const earnings=[
    gas?'What should PSE have to deliver to earn more on gas service?':'PSE should earn a higher return only for better reliability',
    'A lower return when utilities miss reliability targets',
    'A bill tying utility profits to fewer and shorter outages',
    'Could you ask the UTC to tie utility profits to reliability?',
    gas&&confirmed?'How does gas reliability affect what PSE earns?':'Would PSE accept a lower return for missing outage targets?'
  ][i]
  const duration=durationOf(p)
  const personal=gas&&(i===0||i===4)?'':duration?(i===2?'I went ':'')+duration+' without power'+[
    ' and a question about PSE’s rates', ' and a suggestion for the UTC', '', ' in my neighborhood',local?' and a question about repairs':' and a question about prevention'
  ][i]:p.impacts.length||p.story.trim()?'My experience during a power outage':''
  const options=[...new Set([
    tone===personalTone&&personal,tone===1&&detailed[i],standard[i],earnings,costs[i],oversight[i],
    energy&&(gas&&i===0&&tone===1?'A question about gas allowance charges and refunds':'Can you explain PSE’s proposed clean energy refund?'),
    credits&&'Could customers get automatic outage credits?',
    personal
  ].filter((s):s is string=>!!s))]
  // Adding an outage can insert a new first option. Keep an explicit choice by its original wording.
  const index=typeof choice==='string'?options.indexOf(choice):choice
  const suggestion=options[index]||options[0]||''
  const wording=(index<0?'':custom.replace(/\s+/g,' ').trim())||suggestion
  return {prefix,options,suggestion,full:[prefix,wording].filter(Boolean).join(' - ')}
}

export function mailLink(to:string,subject:string,body:string){
  const recipients=to.split(',').map(a=>a.trim()).join(',')
  // Always hand off the whole current draft in a single user-initiated link.
  // Encode the filing URLs as body text so their query strings stay intact.
  const title=encodeURIComponent(subject.replace(/[\r\n]+/g,' '))
  const text=encodeURIComponent(body.replace(/\r\n?|\n/g,'\r\n'))
  return {href:'mailto:'+recipients+'?subject='+title+'&body='+text}
}

// Only the site root belongs in an invitation. No form fields or current page
// paths, query parameters or fragments are needed for sharing.
export function toolShare(origin:string){
  let site=''
  try{
    const url=new URL(origin)
    if(url.protocol==='https:'&&!/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)&&!url.hostname.endsWith('.local')){
      site=url.origin+'/'
    }
  }catch{ /* The standalone review has no web origin. */ }
  const subject='WA Power Accountability Action Hub'
  const text='Ask for fewer outages and a clear plan for grid improvements. Write to Washington officials and PSE with WA Power Accountability.\n'+(site||'[site link after publication]')
  return {text,site,email:mailLink('',subject,text).href,sms:'sms:?body='+encodeURIComponent(text)}
}
