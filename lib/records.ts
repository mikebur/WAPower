// All policy dates are Washington calendar dates. Review dates are exclusive.
export const dayInWA=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{
  timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'
}).format(now)
export const displayDay=(day:string)=>new Intl.DateTimeFormat('en-US',{
  month:'short',day:'numeric',year:'numeric',timeZone:'UTC'
}).format(new Date(day+'T12:00:00Z'))

export const urls={
  rates:'https://www.utc.wa.gov/get-help-utility-or-transportation-service/submit-comment',
  orders:'https://www.utc.wa.gov/casedocket/2026/260005/orders',
  pbr:'https://www.utc.wa.gov/regulated-industries/utilities/energy/performance-based-regulation-pbr/timeline-and-participation',
  metrics:'https://apiproxy.utc.wa.gov/cases/GetDocument?docID=670&year=2021&docketNumber=210590',
  staffSummary:'https://wapower.hothousesoftware.com/utc#penalties',
  notices:'https://www.utc.wa.gov/casedocket/2021/210590/docsets',
  divisions:'https://www.utc.wa.gov/contact-us/commission-division',
  law:'https://app.leg.wa.gov/WAC/default.aspx?cite=480-100-398',
  projects:'https://www.pse.com/pages/pse-projects/current-system-improvement-projects',
  customerCare:'https://www.pse.com/en/logcustomerfeedback',
  districts:'https://app.leg.wa.gov/districtfinder/',
  terms:'https://app.leg.wa.gov/rcw/default.aspx?cite=44.04.021',
  directory:'https://leg.wa.gov/legislators/?activeView=MemberList',
  cities:'https://mrsc.org/research-tools/washington-city-and-town-profiles',
  counties:'https://mrsc.org/research-tools/county-profiles',
}
export type Docket={
  id:string, label:string, source:string, checked:string, review:string,
  closed:string, scheduled?:string, statusURL:string,
  // Only a published notice can open a new window. Times must include the UTC offset.
  window?:{start:string,end:string,notice:string},
  final?:{date:string,url:string}
}
export const dockets:Docket[]=[
  {id:'UE-260005 / UG-260006',label:'PSE rate case',checked:'2026-12-27',review:'2027-01-03',
    closed:'2026-11-12',scheduled:'2027-01-27',source:urls.rates,statusURL:urls.orders},
  {id:'U-210590',label:'Performance-based regulation',checked:'2026-12-27',review:'2027-01-03',
    closed:'2026-10-09',source:urls.pbr,statusURL:urls.notices}
]
export const reviewDates={
  government:{checked:'2026-12-27',review:'2027-01-11'},
  contacts:{checked:'2026-12-27',review:'2027-03-27'},
  coverage:{checked:'2026-12-27',review:'2027-03-27'},
  rates:{checked:'2026-12-27',review:'2027-01-27'},
  performance:{checked:'2026-12-27',review:'2027-04-01'},
  credits:{checked:'2026-12-27',review:'2027-04-01'},
  energy:{checked:'2026-12-26',review:'2027-01-27'},
  local:{checked:'2026-12-26',review:'2027-01-11'}
}
export function docketState(d:Docket,now=new Date()){
  const day=dayInWA(now)
  const stale=day>=d.review||day<d.checked
  const w=d.window
  if(d.final&&day>=d.final.date&&d.final.url){
    return {kind:'final',label:'Order issued',url:d.final.url,stale,
      text:'Read the order dated '+displayDay(d.final.date)+' and ask how the commission will track results.'}
  }
  if(w&&w.notice&&!stale&&Date.parse(w.start)<=now.getTime()&&now.getTime()<Date.parse(w.end)){
    return {kind:'open',label:'Comments open',url:w.notice,stale,
      text:'Use the current notice for filing instructions. Deadline '+new Date(w.end).toLocaleString('en-US',{timeZone:'America/Los_Angeles',timeZoneName:'short'})+'.'}
  }
  if(d.scheduled&&day>=d.scheduled){
    return {kind:'check',label:'Check orders',url:d.statusURL,stale,
      text:'A decision was scheduled for '+displayDay(d.scheduled)+'. Check for an issued order before relying on proposed rates.'}
  }
  if(stale||w&&now.getTime()>=Date.parse(w.end)){
    return {kind:'check',label:'Verify status',url:d.statusURL,stale,
      text:'Check the latest notice before filing. This draft asks about the current process.'}
  }
  return d.scheduled
    ? {kind:'closed',label:'Comments closed',url:d.statusURL,stale,
       text:'Comments closed '+displayDay(d.closed)+'. A decision is scheduled for '+displayDay(d.scheduled)+'.'}
    : {kind:'verify',label:'Check notices',url:d.statusURL,stale,
       text:'The last confirmed deadline was '+displayDay(d.closed)+'. Check for a new notice before filing.'}
}
export function registerSources(r:{report:string,proposal:string,tariff:string,ofgem:string},refund:string,serviceMap:string){
  return [
    ...dockets.map(d=>({label:d.label,url:d.source,checked:d.checked,review:d.review})),
    {label:'UTC contact directory',url:urls.divisions,...reviewDates.contacts},
    {label:'PSE infrastructure contacts',url:urls.projects,...reviewDates.contacts},
    {label:'Legislative terms',url:urls.terms,...reviewDates.government},
    {label:'Washington local offices',url:urls.cities,...reviewDates.local},
    {label:'PSE service map',url:serviceMap,...reviewDates.coverage},
    {label:'Revised rate proposal',url:r.proposal,...reviewDates.rates},
    {label:'2025 outage results',url:r.report,...reviewDates.performance},
    {label:'Reliability reporting rule',url:urls.law,...reviewDates.performance},
    {label:'PSE credit terms',url:r.tariff,...reviewDates.credits},
    {label:'British storm payments',url:r.ofgem,...reviewDates.credits},
    {label:'PSE clean energy filing',url:refund,...reviewDates.energy}
  ]
}
