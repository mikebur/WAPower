// Run after npm run build, also imported by the compiled Worker smoke test.
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import site from '../scripts/node-worker.mjs'
import catalog from '../data/ekc-archive.json' with { type: 'json' }

const base = '/ekc-pud-archive'
const asset = (path) => readFileSync('dist/client' + path)
const search = JSON.parse(asset(base + '/search.json'))
const routes = new Set([base, ...catalog.pages.map((p) => base + '/' + p.slug)])
const files = new Set(catalog.documents.map((d) => base + '/pdfs/' + d.file))
assert.equal(routes.size, 25)
assert.equal(files.size, 12)
assert.equal(catalog.missing.length, 6)
assert.equal(Object.keys(search).length, 36)

async function read(path) {
  const res = await site.fetch(
    new Request('https://review.example' + path),
    {},
    { props: {}, waitUntil() {} },
  )
  assert.equal(res.status, 200, path)
  const html = (await res.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  assert.doesNotMatch(html, /<(?:form|img|iframe|object|embed)\b|\u2014|\/api\/counts/i)
  assert.match(html, /Historical archive/)
  return html
}

function verifyAnchors(html, snapshot) {
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)) {
    const [path, fragment] = href.split('#')
    assert.ok(href === '/' || href === snapshot || routes.has(path) || files.has(href), href)
    if (fragment) assert.ok(html.includes('id="' + fragment + '"'), href)
  }
}

const index = await read(base)
verifyAnchors(index)
for (const page of catalog.pages) {
  const route = base + '/' + page.slug
  assert.ok(index.includes('href="' + route + '"'), route)
  assert.ok(search[page.slug].length > 50)
  const html = await read(route)
  assert.match(html, /class="ek-prose"/)
  assert.ok(html.includes(page.captured))
  assert.ok(html.includes('href="' + page.snapshot + '"'))
  assert.match(
    page.snapshot,
    /^https:\/\/web\.archive\.org\/web\/\d{14}\/https?:\/\/(?:www\.)?ekc-pud\.org\//,
  )
  verifyAnchors(html, page.snapshot)
}
for (const doc of catalog.documents) {
  const path = base + '/pdfs/' + doc.file
  assert.equal(index.split('href="' + path + '"').length, 3, path)
  assert.ok(index.includes('download="' + doc.file + '"'))
  assert.ok(search[doc.file].length > 50)
  const bytes = asset(path)
  assert.equal(bytes.length, doc.size)
  assert.ok(bytes.length < 25 * 1024 * 1024)
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
  assert.equal(createHash('sha256').update(bytes).digest('hex'), doc.downloadSha256)
}
console.log('Verified 24 archive pages, 12 bundled PDFs, search entries and allowed link destinations.')
