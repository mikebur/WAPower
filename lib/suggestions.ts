type Address={street:string,city:string,zip:string}
const endpoint='https://webgis.dor.wa.gov/arcgis/rest/services/Locators/WA_Address/GeocodeServer/suggest'
const json=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})

// Offer specific WA street addresses only. A suggestion never determines jurisdiction.
export function parseSuggestions(rows:unknown,query:string){
  const direction=(value:string)=>value.toUpperCase().match(/^\S+\s+(N|S|E|W|NE|NW|SE|SW)\.?\s+\S/)?.[1]
  const requested=direction(query)
  const suggestions:Address[]=[]
  const seen=new Set<string>()
  if(!Array.isArray(rows))return suggestions
  for(const row of rows){
    if(row?.isCollection!==false||typeof row.text!=='string')continue
    const parts=String(row.text).match(/^(\d[^,]{1,124}),\s*([^,]{1,60}),\s*WA,?\s+(98\d{3}|99[0-4]\d{2})(?:-\d{4})?$/i)
    if(!parts)continue
    const [,street,rawCity,zip]=parts
    if(street.split(' ')[0].toLowerCase()!==query.split(' ')[0].toLowerCase())continue
    if(requested&&direction(street)!==requested)continue
    const city=rawCity===rawCity.toUpperCase()?rawCity.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()):rawCity
    const key=[street,city,zip].join('|').toLowerCase()
    if(seen.has(key))continue
    seen.add(key)
    suggestions.push({street:street.trim(),city:city.trim(),zip})
    if(suggestions.length===5)break
  }
  return suggestions
}

export async function suggestRequest(req:Request,fetcher:typeof fetch=fetch){
  if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Expected JSON.'},415)
  if(Number(req.headers.get('content-length'))>512)return json({error:'Address too long.'},413)
  const raw=await req.text()
  if(raw.length>512)return json({error:'Address too long.'},413)
  let street
  try{street=JSON.parse(raw)?.street}catch{return json({error:'Check the street.'},400)}
  if(typeof street!=='string'||street.length<7||street.length>125||!/^\d[\p{L}\d .'\u2019/-]* [\p{L}\d .'\u2019/-]+$/u.test(street)||/\b(?:unit|apartment|apt|suite|ste)\b/i.test(street))return json({suggestions:[]})
  const ctrl=new AbortController()
  const timer=setTimeout(()=>ctrl.abort(),3500)
  try{
    const res=await fetcher(endpoint,{method:'POST',body:new URLSearchParams({text:street,maxSuggestions:'10',f:'json'}),signal:ctrl.signal,redirect:'error'})
    if(!res.ok)throw Error()
    const data=await res.json() as {suggestions?:unknown}
    if(!Array.isArray(data?.suggestions))throw Error()
    return json({suggestions:parseSuggestions(data.suggestions,street)})
  }catch{return json({error:'Suggestions unavailable. Enter your city and ZIP code.'},503)}
  finally{clearTimeout(timer)}
}
