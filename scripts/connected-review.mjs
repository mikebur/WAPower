// Run the compiled site on this computer. No cookies, analytics or request logging.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {extname} from 'node:path'
import site from './node-worker.mjs'

const types={'.zip':'application/zip','.gz':'application/gzip','.html':'text/html; charset=utf-8','.json':'application/json','.geojson':'application/geo+json','.png':'image/png','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'}
const loopback='127.0.0.1'
const server=createServer(async(req,res)=>{
  const host=loopback+':'+server.address().port
  const origin='http://'+host
  const fail=(status)=>{res.writeHead(status);res.end()}
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.headers.host!==host||!req.url.startsWith('/')||req.url.startsWith('//'))return fail(403)
  try{
    const {pathname}=new URL(req.url,origin)
    if (req.method === 'GET' && pathname === '/utc/u-210590-2026-12-29.pdf') {
      res.setHeader('Content-Type', 'application/pdf')
      return res.end(readFileSync(new URL('../dist/client' + pathname, import.meta.url)))
    }
    if (req.method === 'GET' && /^\/ekc-pud-archive\/(?:search\.json|pdfs\/[\w.-]+\.pdf)$/.test(pathname) && !pathname.includes('..')) {
      res.setHeader('Content-Type', pathname.endsWith('.pdf') ? 'application/pdf' : 'application/json')
      return res.end(readFileSync(new URL('../dist/client' + pathname, import.meta.url)))
    }
    // Serve only the standalone map and its bundled files. Keep the hub policy unchanged.
    if(req.method==='GET' && (pathname==='/pse-lines/' || /^\/pse-lines\/(?:grid\.css|(?:grid|geometry|address)\.js|coverage\.json|live\.html)$/.test(pathname) ||
      /^\/data\/pse-infrastructure\/(?:manifest\.json|[a-z0-9_]+\.\d+\.geojson\.gz)$/.test(pathname) || /^\/pse-lines\/(?:assets\/(?:images\/)?|data\/)[a-z0-9_.-]+$/i.test(pathname))){
      const path=pathname==='/pse-lines/'?'/pse-lines/index.html':pathname
      const type=types[extname(path)]
      if(!type||path.includes('..'))return fail(404)
      res.setHeader('Content-Type',type)
      res.setHeader('Content-Security-Policy',"connect-src 'self' https://services1.arcgis.com https://overpass-api.de https://overpass.private.coffee; frame-ancestors 'none'; form-action 'none'; base-uri 'none'")
      return res.end(readFileSync(new URL('../dist/client'+path,import.meta.url)))
    }
    let request
    if(req.method==='POST'&&['/api/lookup','/api/map-lookup','/api/suggest'].includes(pathname)){
      if(req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return fail(403)
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>4096)return fail(413)
        chunks.push(chunk)
      }
      request=new Request(origin+pathname,{method:'POST',headers:{'Content-Type':'application/json'},body:Buffer.concat(chunks)})
    }else if(req.method==='GET'&&(pathname==='/'||pathname==='/utc'||/^\/ekc-pud-archive(?:\/[a-z0-9-]+)?\/?$/.test(pathname))){
      request=new Request(origin+pathname)
    }else if(req.method==='GET'&&(/^\/_next\/static\/[a-z0-9_./-]+$/i.test(pathname)||['/favicon.svg','/cascades.webp','/rainier.webp'].includes(pathname))&&!pathname.includes('..')&&Object.hasOwn(types,extname(pathname))){
      const asset=readFileSync(new URL('../dist/client'+pathname,import.meta.url))
      res.setHeader('Content-Type',types[extname(pathname)])
      return res.end(asset)
    }else return fail(404)
    const result=await site.fetch(request,{},{props:{},waitUntil(){}})
    const body=Buffer.from(await result.arrayBuffer())
    res.writeHead(result.status,{'Content-Type':result.headers.get('Content-Type')||'text/plain'})
    res.end(body)
  }catch{fail(500)}
})
server.listen(0,loopback,()=>{
  const url='http://'+loopback+':'+server.address().port+'/'
  console.log(url)
  console.log('WA Power Accountability · Connected review on this Mac only')
  console.log('Leave this window open for address lookup. Press Control-C to stop the review.')
  if(process.argv.includes('--open')&&process.platform==='darwin'){
    execFile('/usr/bin/open',[url],err=>{if(err)console.log('Open the address above in your browser.')})
  }
})
