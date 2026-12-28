// Export a portable review copy. It cannot make network requests to a Sites Worker.
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createRequire} from 'node:module'

const icon='data:image/svg+xml;base64,'+readFileSync('./public/favicon.svg').toString('base64')
const scene='data:image/webp;base64,'+readFileSync('./public/cascades.webp').toString('base64')
const style=readFileSync('./app/globals.css','utf8').replace('/cascades.webp',scene)
const helper=`
import samples from '../data/review-samples.json'
async function offlineLookup(url,req) {
  const input=JSON.parse(req.body)
  const sample=samples.find(s=>s.street.toLowerCase()===input.street?.toLowerCase()&&s.city.toLowerCase()===input.city?.toLowerCase()&&s.zip===input.zip)
  if(!sample)return {ok:false,json:async()=>({error:'Open the connected review to look up your address. This standalone file only supports public examples.'})}
  const fields={city:sample.area?'':sample.city,ld:sample.ld,county:sample.county,council:sample.council}
  return {ok:true,json:async()=>({...fields,roster:'unverified',rosterStatus:'verify',rosterNote:'Offline example. Check the official directory for serving legislators.',legislators:[]})}
}
`
const examples=`<div className="example">
  <label>Public sample address<select aria-label="Try a sample address" value={samples.find(s=>s.street===p.street&&s.city===p.city&&s.zip===p.zip)?.zip||''}
    onChange={event=>{
      const sample=samples.find(s=>s.zip===event.target.value)
      setError('')
      if(!sample){setP({...p,street:'',city:'',zip:''});return}
      setP({...p,street:sample.street,city:sample.city,zip:sample.zip})
    }}>
    <option value="">Try a sample address</option>
    {samples.map(s=><option key={s.zip} value={s.zip}>{s.county} · {s.area||s.city}</option>)}
  </select></label>
</div>`
let contents=helper+readFileSync('app/page.tsx','utf8')
  .replace('const offlineReview=false','const offlineReview=true')
  .replace('controller.signal,fetch)','controller.signal,offlineLookup)')
  .replace("toolShare(window.location.origin)","toolShare('')")
  .replace('<fieldset disabled={busy} className="form-fields">','$&'+examples)
  .replace('wa-power-actions-v1','wa-power-offline-review')
  .replace('/favicon.svg',icon)
if(contents.includes("window.location.origin")||contents.includes("await fetch(")||!contents.includes('Try a sample address')||!contents.includes('const offlineReview=true')||!contents.includes('controller.signal,offlineLookup)')||contents.includes('controller.signal,fetch)'))throw Error('Update offline entry for current page')
const plugin={name:'local-preview',setup(b){
  b.onLoad({filter:/app\/page\.tsx$/},()=>({contents,loader:'tsx',resolveDir:resolve('app')}))
}}
const shared={bundle:true,jsx:'automatic',minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'},plugins:[plugin]}
const js=(await build({...shared,stdin:{contents:"import {createRoot} from 'react-dom/client'; import Home from './app/page'; createRoot(document.getElementById('app')).render(<Home/>);",loader:'tsx',resolveDir:process.cwd()},platform:'browser'})).outputFiles[0].text
const ssr=(await build({...shared,entryPoints:['app/page.tsx'],platform:'node',external:['react','react/jsx-runtime','react-dom']})).outputFiles[0].text
const mod={exports:{}}
new Function('require','module','exports',ssr)(createRequire(import.meta.url),mod,mod.exports)
const fallback=renderToStaticMarkup(createElement(mod.exports.default))
writeFileSync(process.argv[2]||'../outputs/WA-Power-Review.html',`<!doctype html><html lang="en"><head><title>WA Power Accountability Action Hub | Offline review</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'; base-uri 'none'; img-src data:"><link rel="icon" href="${icon}"><style>${style}</style></head><body><noscript>Open this file in a browser with JavaScript enabled to try the example addresses.</noscript><div id="app">${fallback}</div><script>${js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`)
