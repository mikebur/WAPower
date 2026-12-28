import type {Match} from './lookup'
import type {Profile} from './messages'

type Address=Pick<Profile,'street'|'city'|'zip'>
type Result=Match|{error:string}

export function addressReady(p:Address){
  return Boolean(p.street.trim()&&p.city.trim()&&/^(?:98\d{3}|99[0-4]\d{2})(?:-\d{4})?$/.test(p.zip.trim()))
}

export function senderForDrafts(profile:Profile,includeAddress:boolean):Profile{
  const {street,city,zip}=profile
  return {...profile,...(includeAddress?{street:street.trim(),city:city.trim(),zip:zip.trim()}:{street:'',city:'',zip:''})}
}

// A unit is useful in correspondence, but the district is determined by the building.
export function lookupAddress(address:Address){
  const street=address.street.trim().replace(/\s+/g,' ').replace(/(?:,\s*|\s+)(?:(?:apt|apartment|unit|suite|ste)\.?(?:\s+#?\s*|#\s*)|#\s*)[a-z0-9-]+\s*$/i,'').trim()
  return {street,city:address.city.trim(),zip:address.zip.trim().slice(0,5)}
}

export function suggestStreet(value:string){
  const street=value.split(/[#,]/,1)[0].replace(/\s+(?:apt|apartment|unit|suite|ste)\b.*$/i,'').trim().replace(/\s+/g,' ')
  return street.length>=7&&street.length<=125&&/^\d[\p{L}\d .'\u2019/-]* [\p{L}\d .'\u2019/-]+$/u.test(street)?street:''
}

export async function findOfficials(address:Address,signal:AbortSignal,request:typeof fetch):Promise<Result>{
  // Build the address request from an explicit allowlist, never the sender profile.
  if(!addressReady(address))return {error:'Enter a street address, city and Washington ZIP code.'}
  const payload=lookupAddress(address)
  const res=await request('/api/lookup',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal})
  const data=await res.json() as Result
  if(!res.ok)return {error:('error' in data&&data.error)||'Check your address and try again.'}
  return data
}
