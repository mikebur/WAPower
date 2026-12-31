// Run after the production build with "node tests/built-worker.mjs".
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {unzipSync} from 'fflate'
import site from '../scripts/node-worker.mjs'
import next from '../data/districts.json' with {type:'json'}
import serving from '../data/previous.json' with {type:'json'}
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(new Date())
const period=today<'2027-01-11'?'2025-26':'2027-28'
const districts=period==='2025-26'?serving:next
const active=[...districts[45],...districts[48]]

const base='https://review.example'
const submit=async(value)=>site.fetch(new Request(base+'/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}),{},{props:{},waitUntil(){}})
const homepage=await site.fetch(new Request(base+'/'),{},{props:{},waitUntil(){}})
assert.equal(homepage.status,200)
const html=await homepage.text()
assert.match(html,/WA Power Accountability Action Hub/)
assert.match(html,/Find My Officials/)
assert.match(html,/Your action plan/)
assert.match(html.replace(/<[^>]+>/g,'').replace(/\s+/g,' '),/Prevent Outages\.\s*Hold Utilities Accountable\./i)
assert.match(html,/High Contrast/)
assert.match(html,/cascades\.webp|class="forest"/)
assert.match(html,/href="#privacy"/)
assert.match(html,/Washington address/)
assert.match(html,/First browser visits/)
assert.match(html,/Addresses submitted/)
const counts = (opts = {}) => site.fetch(new Request(base+'/api/counts', opts), {}, {props:{},waitUntil(){}})
const unavailable = await counts()
assert.equal(unavailable.status, 503) // Node review has no D1 binding
assert.match(unavailable.headers.get('Cache-Control'), /no-store/)
const headers = { Origin: base, 'X-WAPower-Visit': '1' }
assert.equal((await counts({ method: 'POST', headers: { ...headers, Origin: 'https://other.example' } })).status, 403)
assert.equal((await counts({ method: 'POST', headers, body: '{}' })).status, 400)
assert.equal((await counts({ method: 'POST', headers })).status, 503)
assert.doesNotMatch(html,/class="compare"|Shareholders fund rising storm payments|Flat \$50 for qualifying 120-hour outages/)
assert.match(html,/Instructions/)
assert.match(html,/<header[^>]*>[\s\S]*?<a [^>]*href="\/pse-lines\/"[^>]*>[\s\S]*?PSE Lines<\/a>[\s\S]*?<\/header>/)
assert.match(html,/<footer[^>]*>[\s\S]*?href="\/ekc-pud-archive"[^>]*>[\s\S]*?EKC-PUD Archive[\s\S]*?<\/footer>/)
assert.match(html, /href="\/utc"[^>]*target="_blank"/)
const utcPage = await site.fetch(new Request(base + '/utc'), {}, { props: {}, waitUntil() {} })
assert.equal(utcPage.status, 200)
const utc = (await utcPage.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
for (const phrase of ['U-210590', 'December 17, 2026', 'Dec 28, 2026', 'Dec 29, 2026', 'January 29, 2027', 'April 2027', '2028', '480-100-398']) {
  assert.ok(utc.includes(phrase), phrase)
}
assert.doesNotMatch(utc, /<form\b|@gmail\.|@hotmail\.|\u2014/i)
assert.match(utc, /id="penalties"/)
assert.match(utc, /GetDocument\?docID=670&amp;year=2021&amp;docketNumber=210590/)
const notice = '/utc/u-210590-2026-12-29.pdf'
assert.equal(utc.split('href="' + notice + '"').length, 3)
assert.ok(utc.includes('href="' + notice + '" download'))
assert.equal(createHash('sha256').update(readFileSync('dist/client' + notice)).digest('hex'),
  'd9119d1bb5640753315ccfeddbbd2171e8758d277e13b07ac706d6b5084802ce')
console.log('UTC page, December notice and public PDF checksum verified')
await import("./ekc-built.mjs")
const mapRoot = 'dist/client/pse-lines/'
const mapPage = readFileSync(mapRoot + 'index.html', 'utf8')
for (const [,path] of mapPage.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)) {
  assert.ok(existsSync(mapRoot + path), 'Missing map dependency ' + path)
}
for (const name of ['pse_counties.json','verified_substations.json','verified_substations.geojson']) {
  assert.deepEqual(readFileSync(mapRoot + 'data/' + name), readFileSync('public/pse-lines/data/' + name))
}
for(const path of ['grid.css','grid.js','address.js','geometry.js','coverage.json','live.html']){
  assert.deepEqual(readFileSync(mapRoot+path),readFileSync('public/pse-lines/'+path))
}
const gridRoot='data/pse-infrastructure/'
const inventory=JSON.parse(readFileSync('dist/client/'+gridRoot+'manifest.json','utf8'))
assert.equal(inventory.layers.length,8)
assert.match(mapPage, /id="addressOpen"/)
assert.match(mapPage, /href="\.\/assets\/pse-lines-kml\.zip"\s+download/)
const archive=readFileSync(mapRoot+'assets/pse-lines-kml.zip')
assert.ok(archive.length < 25*1024*1024)
const kml=unzipSync(archive)
assert.equal(Object.keys(kml).length,8)
for(const {id,count} of inventory.layers){
  const name=Object.keys(kml).find(key=>key.startsWith(id.split('_')[0]+'_') && key.endsWith('.kml'))
  assert.ok(name,'Missing KML layer '+id)
  const contents=Buffer.from(kml[name]).toString()
  assert.equal(contents.match(/<Placemark>/g)?.length,count)
  assert.doesNotMatch(contents,/<NetworkLink>|<script|<address>/i)
}
for(const layer of inventory.layers)for(const part of layer.parts){
  const bytes=readFileSync('dist/client/'+gridRoot+part.file)
  assert.equal(bytes.length,part.bytes)
  assert.ok(bytes.length < 25*1024*1024)
  assert.deepEqual(bytes,readFileSync('public/'+gridRoot+part.file))
}
const liveMap=readFileSync(mapRoot+'live.html','utf8')
assert.equal(liveMap.match(/type="checkbox"/g).length, 8)
assert.deepEqual([...liveMap.matchAll(/map\.createPane\('([^']+)'\)\.style\.zIndex = (\d+)/g)].map(m=>[m[1],Number(m[2])]), [
  ['refLabelsPane',250], ['countiesPane',350], ['hifldPane',410], ['osmTxPane',420],
  ['osmFeederPane',430], ['osmSubPane',440], ['customPane',460], ['pinsPane',500],
])
assert.match(html,/5\s*(?:<!-- -->\s*)?(?:of|Actions)|of (?:<!-- -->)?5/i)
assert.doesNotMatch(html,/Choose districts|Internet required|WA legislative district/i)
assert.match(html,/role="combobox"/)
assert.match(html,/Street address/)
assert.doesNotMatch(html,/Select district/)
for(const link of html.matchAll(/(?:href|src)="(\/(?:_next\/|favicon)[^"]*)"/g))assert.ok(existsSync('dist/client'+link[1]),link[1])
console.log('Rendered homepage, styles and script references verified')
const oldFetch=globalThis.fetch
const expected=[
  {street:'15670 NE 85th St',zip:'98052',coordinates:{x:-122.13140958844,y:47.678634408348},ld:48,council:6},
  {street:'7040 208th Ave NE',zip:'98053',coordinates:{x:-122.062660606913,y:47.668609066466},ld:45,council:3}
]
let serviceCalls=0
try{
  globalThis.fetch=async(request)=>{
    const u=new URL(request.url||request)
    if(u.hostname==='geocoding.geo.census.gov'){
      const s=expected.find(item=>u.searchParams.get('address')===item.street+', Redmond, WA '+item.zip)
      assert.ok(s)
      const geographies={Counties:[{NAME:'King County',STATE:'53'}],'2026 State Legislative Districts - Upper':[{SLDU:'0'+s.ld,BASENAME:String(s.ld)}],'2026 State Legislative Districts - Lower':[{SLDL:'0'+s.ld}]}
      if(s.zip==='98052')geographies['Incorporated Places']=[{NAME:'Redmond city'}]
      else geographies['Census Designated Places']=[{NAME:'Union Hill-Novelty Hill CDP'}]
      return Response.json({result:{addressMatches:[{coordinates:s.coordinates,geographies,addressComponents:{state:'WA'}}]}})
    }
    if(u.hostname==='gismaps.kingcounty.gov'){
      const s=expected.find(item=>item.coordinates.x+','+item.coordinates.y===u.searchParams.get('geometry'))
      assert.ok(s)
      return Response.json({features:[{attributes:{KCCDST:String(s.council)}}]})
    }
    if(u.hostname==='leg.wa.gov')return new Response(active.map((m,i)=>'<tr data-id="member-'+(i+1)+'" data-chamber="'+(m.chamber==='Senator'?'Senate':'House of Representatives')+'" data-district="'+m.district+'"></tr>').join(''))
    if(u.hostname==='wslwebservices.leg.wa.gov'){
      assert.equal(u.searchParams.get('biennium'),period)
      serviceCalls++
      return new Response('<ArrayOfMember>'+active.map((m,i)=>'<Member><Id>'+(i+1)+'</Id><Name>'+m.name+'</Name><Agency>'+(m.chamber==='Senator'?'Senate':'House')+'</Agency><Party>'+m.party+'</Party><District>'+m.district+'</District><Phone>'+m.phone+'</Phone><Email>'+m.email+'</Email><FirstName>'+m.name.split(' ')[0]+'</FirstName><LastName>'+m.last+'</LastName></Member>').join('')+'</ArrayOfMember>')
    }
    throw new Error('Unexpected request')
  }
  const point=await site.fetch(new Request(base+'/api/map-lookup',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({street:expected[0].street,city:'Redmond',zip:expected[0].zip})
  }),{},{props:{},waitUntil(){}})
  assert.equal(point.status,200)
  assert.deepEqual(await point.json(),{county:'King',point:{lat:expected[0].coordinates.y,lng:expected[0].coordinates.x}})
  for (const row of expected){
    const res=await submit({street:row.street,city:'Redmond',zip:row.zip})
    assert.equal(res.status,200)
    const body=await res.json()
    assert.equal(body.city,row.ld===48?'Redmond':'')
    assert.equal(body.ld,row.ld)
    assert.deepEqual(body.point,{lat:row.coordinates.y,lng:row.coordinates.x})
    assert.match(res.headers.get('Cache-Control'),/no-store/)
    assert.equal(body.council,row.council)
    assert.equal(body.legislators.length,3)
    assert.equal(body.roster,period)
    assert.equal(body.rosterStatus,'current')
    console.log('Worker response with recorded geography values',row.zip,body.ld,body.council,body.legislators.map(l=>l.name))
  }
  assert.equal(serviceCalls,1)
  globalThis.fetch=async()=>{throw new DOMException('Aborted','AbortError')}
  assert.equal((await submit({street:expected[0].street,city:'Redmond',zip:'98052'})).status,503)
  assert.equal((await submit({manual:true,city:'Bellingham',ld:40,county:'Whatcom'})).status,400)
  assert.equal((await submit({})).status,400)
  console.log('Worker cache, address-only lookup, timeout and invalid input verified')
}finally{globalThis.fetch=oldFetch}
if(process.argv[2]){
  const preview=readFileSync(process.argv[2],'utf8')
  assert.ok(preview.includes('data:image/webp;base64'))
  assert.ok(preview.includes('Offline review'))
  assert.ok(preview.includes('7040 208th Ave NE'))
  assert.ok(!preview.includes('22845 NE Cedar'))
  assert.ok(!/<script[^>]* src=/.test(preview))
  const js=preview.match(/<script>([\s\S]+)<\/script>/)[1]
  new Function(js)
  assert.ok(!js.includes('window.location.origin'))
  assert.ok(preview.includes("connect-src 'none'"))
  assert.ok(preview.includes('href="#privacy"'))
  console.log('Review HTML, embedded illustration, script syntax and offline mode verified')
}
